const API_ROOT = "https://api.telegram.org";

/** Calls a Telegram Bot API method and returns its result, throwing a readable error otherwise. */
export async function tg(token, method, payload = {}) {
  const res = await fetch(`${API_ROOT}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!data.ok) {
    const description = data.description || `Telegram API error (${res.status})`;
    const error = new Error(description);
    error.retryAfter = data.parameters?.retry_after;
    throw error;
  }
  return data.result;
}

/** Turns the stored buttons array into a Telegram inline keyboard (2 per row by default). */
export function buildKeyboard(buttons = []) {
  const rows = [];
  for (const button of buttons) {
    if (!button?.text) continue;
    const rowIndex = Number.isFinite(Number(button.row)) ? Number(button.row) : 0;
    const item = button.url
      ? { text: button.text, url: button.url }
      : { text: button.text, callback_data: (button.callback || button.text).slice(0, 64) };
    if (!rows[rowIndex]) rows[rowIndex] = [];
    rows[rowIndex].push(item);
  }
  const compact = rows.filter((row) => row && row.length);
  return compact.length ? { inline_keyboard: compact } : undefined;
}

function clip(text, max) {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function mediaMethod(mediaType) {
  switch (mediaType) {
    case "photo":
      return "sendPhoto";
    case "video":
      return "sendVideo";
    case "audio":
      return "sendAudio";
    case "document":
      return "sendDocument";
    default:
      return "sendPhoto";
  }
}

/**
 * Sends one post to one chat. Returns the Telegram message object.
 * Polls use sendPoll; albums use sendMediaGroup; a single file uses its own method.
 */
export async function sendPostToChat(token, chatId, post) {
  const keyboard = buildKeyboard(post.buttons || []);
  const parseMode = post.parse_mode && post.parse_mode !== "none" ? post.parse_mode : undefined;
  const media = (post.media || []).filter(Boolean);

  // Polls cannot carry an inline keyboard in the Bot API — the caption message below does.
  if (post.poll_question && (post.poll_options || []).filter(Boolean).length >= 2) {
    const poll = await tg(token, "sendPoll", {
      chat_id: chatId,
      question: clip(post.poll_question, 300),
      options: post.poll_options.filter(Boolean).slice(0, 10).map((text) => ({ text: clip(text, 100) })),
      is_anonymous: post.poll_anonymous !== false,
      allows_multiple_answers: !!post.poll_multiple,
    });
    const note = (post.content || "").trim();
    if (note) {
      await tg(token, "sendMessage", {
        chat_id: chatId,
        text: clip(note, 4000),
        ...(parseMode ? { parse_mode: parseMode } : {}),
        ...(keyboard ? { reply_markup: keyboard } : {}),
      });
    } else if (keyboard) {
      await tg(token, "sendMessage", {
        chat_id: chatId,
        text: "🗳️ صوّت في الاستطلاع أعلاه",
        reply_markup: keyboard,
      });
    }
    return poll;
  }

  if (!media.length) {
    return tg(token, "sendMessage", {
      chat_id: chatId,
      text: clip(post.content || post.title || "—", 4000),
      ...(parseMode ? { parse_mode: parseMode } : {}),
      ...(keyboard ? { reply_markup: keyboard } : {}),
    });
  }

  if (post.media_type === "album" && media.length > 1) {
    const group = media.slice(0, 10).map((url, index) => ({
      type: post.media_kind === "video" ? "video" : "photo",
      media: url,
      ...(index === 0 && post.content ? { caption: clip(post.content, 900), ...(parseMode ? { parse_mode: parseMode } : {}) } : {}),
    }));
    const sent = await tg(token, "sendMediaGroup", { chat_id: chatId, media: group });
    if (keyboard) {
      await tg(token, "sendMessage", { chat_id: chatId, text: "⬇️ روابط سريعة", reply_markup: keyboard });
    }
    return Array.isArray(sent) ? sent[0] : sent;
  }

  return tg(token, mediaMethod(post.media_type), {
    chat_id: chatId,
    [post.media_type === "photo" ? "photo" : post.media_type === "video" ? "video" : post.media_type === "audio" ? "audio" : "document"]: media[0],
    ...(post.content ? { caption: clip(post.content, 1000), ...(parseMode ? { parse_mode: parseMode } : {}) } : {}),
    ...(keyboard ? { reply_markup: keyboard } : {}),
  });
}