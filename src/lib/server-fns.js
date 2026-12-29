import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { tg, sendPostToChat } from "@/lib/telegram.server";

function nowIso() {
  return new Date().toISOString();
}

function listOf(result) {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

/* ------------------------------- Bots ------------------------------- */

export const createBot = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ token: z.string().min(10).max(200), name: z.string().max(120).optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const me = await tg(data.token.trim(), "getMe");
    const record = await base44.entities.TelegramBot.create({
      name: data.name?.trim() || me.first_name || me.username,
      username: me.username || "",
      token: data.token.trim(),
      bot_id: String(me.id),
      status: "active",
      last_checked: nowIso(),
    });
    await base44.entities.AuditLog.create({
      action: "ربط بوت جديد",
      target: me.username ? `@${me.username}` : String(me.id),
      details: "تم التحقق من التوكن عبر Telegram Bot API",
      actor_email: context.user?.email || "",
      severity: "info",
      at: nowIso(),
    });
    return { ok: true, bot: { ...record, token: undefined }, username: me.username };
  });

export const testBot = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ botId: z.string() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const bot = await base44.entities.TelegramBot.get(data.botId);
    try {
      const me = await tg(bot.token, "getMe");
      await base44.entities.TelegramBot.update(bot.id, {
        status: "active",
        error_message: "",
        last_checked: nowIso(),
        username: me.username || bot.username,
        bot_id: String(me.id),
      });
      return { ok: true, username: me.username, name: me.first_name };
    } catch (error) {
      await base44.entities.TelegramBot.update(bot.id, {
        status: "error",
        error_message: error.message,
        last_checked: nowIso(),
      });
      return { ok: false, error: error.message };
    }
  });

/* --------------------------- Destinations --------------------------- */

export const createDestination = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      botId: z.string(),
      chatId: z.string().min(2).max(120),
      type: z.enum(["channel", "group", "supergroup"]),
      folder: z.string().max(80).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const bot = await base44.entities.TelegramBot.get(data.botId);
    const chatId = data.chatId.trim();
    const chat = await tg(bot.token, "getChat", { chat_id: chatId });
    const botMe = await tg(bot.token, "getMe");
    let canPost = false;
    try {
      const member = await tg(bot.token, "getChatMember", { chat_id: chat.id, user_id: botMe.id });
      canPost = ["administrator", "creator"].includes(member.status);
    } catch {
      canPost = false;
    }
    const record = await base44.entities.Destination.create({
      title: chat.title || chat.username || chatId,
      username: chat.username || "",
      chat_id: String(chat.id),
      type: chat.type === "channel" ? "channel" : chat.type === "supergroup" ? "supergroup" : data.type,
      bot_id: bot.id,
      status: canPost ? "active" : "error",
      members_count: chat.members_count ?? undefined,
      can_post: canPost,
      folder: data.folder || "",
      last_checked: nowIso(),
      error_message: canPost ? "" : "البوت ليس مشرفاً في هذه الوجهة — أضفه كمشرف مع صلاحية النشر",
    });
    return { ok: true, destination: record, canPost };
  });

export const checkDestination = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ destinationId: z.string() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const destination = await base44.entities.Destination.get(data.destinationId);
    const bot = await base44.entities.TelegramBot.get(destination.bot_id);
    try {
      const me = await tg(bot.token, "getMe");
      const member = await tg(bot.token, "getChatMember", { chat_id: destination.chat_id, user_id: me.id });
      const canPost = ["administrator", "creator"].includes(member.status);
      await base44.entities.Destination.update(destination.id, {
        can_post: canPost,
        status: canPost ? "active" : "error",
        last_checked: nowIso(),
        error_message: canPost ? "" : "البوت ليس مشرفاً — صلاحية النشر غير متاحة",
      });
      return { ok: true, canPost, role: member.status };
    } catch (error) {
      await base44.entities.Destination.update(destination.id, {
        status: "error",
        last_checked: nowIso(),
        error_message: error.message,
      });
      return { ok: false, error: error.message };
    }
  });

export const sendTestMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ destinationId: z.string(), text: z.string().max(1000).optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const destination = await base44.entities.Destination.get(data.destinationId);
    if (!destination.bot_id) return { ok: false, error: "لا يوجد بوت مرتبط بهذه الوجهة" };
    const bot = await base44.entities.TelegramBot.get(destination.bot_id);
    const text =
      data.text?.trim() ||
      `✅ رسالة تجريبية من SHAHEEN PUBLISHER\n\nالبوت @${bot.username || bot.bot_id} يستطيع النشر في «${destination.title}».`;
    try {
      const message = await tg(bot.token, "sendMessage", { chat_id: destination.chat_id, text });
      await base44.entities.Destination.update(destination.id, {
        can_post: true,
        status: "active",
        last_checked: nowIso(),
        error_message: "",
      });
      await base44.entities.PublishLog.create({
        post_title: "اختبار نشر",
        destination_title: destination.title,
        destination_chat_id: destination.chat_id,
        status: "success",
        telegram_message_id: message?.message_id ? String(message.message_id) : "",
        at: nowIso(),
      });
      return { ok: true, messageId: message?.message_id, username: destination.username || "" };
    } catch (error) {
      await base44.entities.Destination.update(destination.id, {
        status: "error",
        last_checked: nowIso(),
        error_message: error.message,
      });
      await base44.entities.PublishLog.create({
        post_title: "اختبار نشر",
        destination_title: destination.title,
        destination_chat_id: destination.chat_id,
        status: "failed",
        error: error.message,
        at: nowIso(),
      });
      return { ok: false, error: error.message };
    }
  });

/* ----------------------------- Publishing ---------------------------- */

async function publishOne(base44, post) {
  const destinationIds = post.destination_ids || [];
  if (!destinationIds.length) {
    await base44.entities.Post.update(post.id, { status: "failed", error_message: "لم يتم اختيار أي وجهة للنشر" });
    return { sent: 0, failed: 0, results: [{ ok: false, error: "لا توجد وجهات" }] };
  }

  const bots = listOf(await base44.entities.TelegramBot.list());
  const destinations = listOf(await base44.entities.Destination.list());
  const results = [];
  let sent = 0;
  let failed = 0;

  for (const destinationId of destinationIds) {
    const destination = destinations.find((item) => item.id === destinationId);
    if (!destination) {
      failed += 1;
      results.push({ ok: false, destination: "وجهة محذوفة", error: "الوجهة غير موجودة" });
      continue;
    }
    const bot = bots.find((item) => item.id === destination.bot_id) || bots[0];
    if (!bot?.token) {
      failed += 1;
      results.push({ ok: false, destination: destination.title, error: "لا يوجد بوت مرتبط بالوجهة" });
      await base44.entities.PublishLog.create({
        post_id: post.id,
        post_title: post.title,
        destination_title: destination.title,
        destination_chat_id: destination.chat_id,
        status: "failed",
        error: "لا يوجد بوت مرتبط بالوجهة",
        at: nowIso(),
      });
      continue;
    }
    try {
      const message = await sendPostToChat(bot.token, destination.chat_id, post);
      sent += 1;
      results.push({ ok: true, destination: destination.title });
      await base44.entities.PublishLog.create({
        post_id: post.id,
        post_title: post.title,
        destination_title: destination.title,
        destination_chat_id: destination.chat_id,
        status: "success",
        telegram_message_id: message?.message_id ? String(message.message_id) : "",
        at: nowIso(),
      });
    } catch (error) {
      failed += 1;
      results.push({ ok: false, destination: destination.title, error: error.message });
      await base44.entities.PublishLog.create({
        post_id: post.id,
        post_title: post.title,
        destination_title: destination.title,
        destination_chat_id: destination.chat_id,
        status: "failed",
        error: error.message,
        at: nowIso(),
      });
    }
  }

  const status = sent > 0 ? "published" : "failed";
  const errorMessage = failed && !sent ? results.find((r) => !r.ok)?.error || "فشل النشر" : "";
  await base44.entities.Post.update(post.id, {
    status,
    published_at: sent > 0 ? nowIso() : post.published_at,
    sent_count: (post.sent_count || 0) + sent,
    failed_count: (post.failed_count || 0) + failed,
    error_message: errorMessage,
  });

  // A repeating post schedules its next occurrence instead of being published once.
  if (sent > 0 && post.repeat && post.repeat !== "none" && post.scheduled_at) {
    const base = new Date(post.scheduled_at);
    const next = new Date(base);
    if (post.repeat === "daily") next.setDate(next.getDate() + 1);
    if (post.repeat === "weekly") next.setDate(next.getDate() + 7);
    if (post.repeat === "monthly") next.setMonth(next.getMonth() + 1);
    const { id, created_date, updated_date, created_by_id, ...rest } = post;
    await base44.entities.Post.create({
      ...rest,
      status: "scheduled",
      scheduled_at: next.toISOString(),
      published_at: undefined,
      error_message: "",
      sent_count: 0,
      failed_count: 0,
    });
  }

  return { sent, failed, results };
}

export const publishPost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ postId: z.string() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const post = await base44.entities.Post.get(data.postId);
    await base44.entities.Post.update(post.id, { status: "publishing" });
    try {
      const outcome = await publishOne(base44, post);
      await base44.entities.AuditLog.create({
        action: "نشر منشور",
        target: post.title,
        details: `نجح ${outcome.sent} · فشل ${outcome.failed}`,
        actor_email: context.user?.email || "",
        severity: outcome.failed ? "warning" : "info",
        at: nowIso(),
      });
      return outcome;
    } catch (error) {
      await base44.entities.Post.update(post.id, { status: "failed", error_message: error.message });
      return { sent: 0, failed: 1, results: [{ ok: false, error: error.message }] };
    }
  });

export const runScheduler = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const due = await base44.entities.Post.filter(
      { status: "scheduled", scheduled_at: { $lte: nowIso() } },
      { sort: "scheduled_at", limit: 20 }
    );
    const items = listOf(due);
    let processed = 0;
    const results = [];
    for (const post of items) {
      await base44.entities.Post.update(post.id, { status: "publishing" });
      const outcome = await publishOne(base44, post);
      processed += 1;
      results.push({ title: post.title, ...outcome });
    }
    return { processed, results };
  });

/* ------------------------- Forced subscription ----------------------- */

export const checkSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ subscriptionId: z.string(), telegramUserId: z.string().min(1).max(32) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const subscription = await base44.entities.ForcedSubscription.get(data.subscriptionId);
    if (!subscription.bot_id) return { ok: false, error: "لم يتم اختيار بوت للتحقق" };
    const bot = await base44.entities.TelegramBot.get(subscription.bot_id);
    try {
      const member = await tg(bot.token, "getChatMember", {
        chat_id: subscription.chat_id,
        user_id: Number(data.telegramUserId),
      });
      const subscribed = ["member", "administrator", "creator"].includes(member.status);
      return { ok: true, subscribed, status: member.status };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  });

/* ------------------------------- AI --------------------------------- */

const AI_PROMPTS = {
  improve: "أعد صياغة النص التالي بالعربية الفصحى بأسلوب جذاب مناسب لقناة تيليجرام، دون مقدمات، وأعد النص فقط.",
  title: "اقترح 5 عناوين قصيرة وجذابة بالعربية للنص التالي، كل عنوان في سطر مستقل دون ترقيم.",
  hashtags: "اقترح 8 هاشتاقات عربية مناسبة للنص التالي، مفصولة بمسافات، دون أي شرح.",
  summarize: "لخّص النص التالي في ثلاث نقاط قصيرة بالعربية.",
  ideas: "اقترح 5 أفكار منشورات جديدة بالعربية بناءً على الموضوع التالي، كل فكرة في سطر.",
  fix: "صحّح الأخطاء الإملائية والنحوية في النص التالي وأعد النص المصحّح فقط.",
};

export const aiAssist = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ action: z.enum(["improve", "title", "hashtags", "summarize", "ideas", "fix"]), text: z.string().min(1).max(4000) }))
  .handler(async ({ data, context }) => {
    const svc = context.getBase44().asServiceRole;
    const output = await svc.integrations.Core.InvokeLLM({
      prompt: `${AI_PROMPTS[data.action]}\n\n---\n${data.text}`,
    });
    return { text: typeof output === "string" ? output : output?.text || "" };
  });