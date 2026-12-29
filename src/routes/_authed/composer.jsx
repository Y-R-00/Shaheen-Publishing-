import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  PenSquare,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  EyeOff,
  Link2,
  Loader2,
  Send,
  CalendarClock,
  Save,
  Sparkles,
  CheckSquare,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader } from "@/components/ui-shared/PageBits";
import MediaUploader from "@/components/composer/MediaUploader";
import ButtonsBuilder from "@/components/composer/ButtonsBuilder";
import PollBuilder from "@/components/composer/PollBuilder";
import TelegramPreview from "@/components/composer/TelegramPreview";
import { publishPost, aiAssist } from "@/lib/server-fns";
import { fromLocalInput, toLocalInput } from "@/lib/format";

export const Route = createFileRoute("/_authed/composer")({
  validateSearch: (search) => ({ post: search.post || undefined }),
  component: ComposerPage,
});

const EMPTY_POLL = { question: "", options: ["", ""], anonymous: true, multiple: false };

function ComposerPage() {
  const { post: editId } = Route.useSearch();
  const navigate = useNavigate();
  const textareaRef = useRef(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [parseMode, setParseMode] = useState("HTML");
  const [media, setMedia] = useState([]);
  const [mediaType, setMediaType] = useState("none");
  const [rows, setRows] = useState([]);
  const [poll, setPoll] = useState(EMPTY_POLL);
  const [pollEnabled, setPollEnabled] = useState(false);
  const [destinations, setDestinations] = useState([]);
  const [selected, setSelected] = useState([]);
  const [scheduledAt, setScheduledAt] = useState("");
  const [repeat, setRepeat] = useState("none");
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(!!editId);

  const publish = useServerFn(publishPost);
  const assist = useServerFn(aiAssist);

  useEffect(() => {
    (async () => {
      const list = await base44.entities.Destination.list({ sort: "title", limit: 200 });
      const items = Array.isArray(list) ? list : list.items || [];
      setDestinations(items.filter((item) => item.can_post !== false));
    })();
  }, []);

  useEffect(() => {
    if (!editId) return;
    (async () => {
      try {
        const post = await base44.entities.Post.get(editId);
        setTitle(post.title || "");
        setContent(post.content || "");
        setParseMode(post.parse_mode || "HTML");
        setMedia(post.media || []);
        setMediaType(post.media_type || "none");
        setSelected(post.destination_ids || []);
        setScheduledAt(toLocalInput(post.scheduled_at));
        setRepeat(post.repeat || "none");
        const grouped = {};
        (post.buttons || []).forEach((button) => {
          const row = Number(button.row) || 0;
          grouped[row] = grouped[row] || [];
          grouped[row].push({ text: button.text || "", url: button.url || "" });
        });
        setRows(Object.keys(grouped).sort((a, b) => a - b).map((key) => grouped[key]));
        if (post.poll_question) {
          setPollEnabled(true);
          setPoll({
            question: post.poll_question,
            options: post.poll_options?.length ? post.poll_options : ["", ""],
            anonymous: post.poll_anonymous !== false,
            multiple: !!post.poll_multiple,
          });
        }
      } catch {
        toast.error("تعذر تحميل المنشور");
      } finally {
        setLoadingRecord(false);
      }
    })();
  }, [editId]);

  function wrap(before, after = before) {
    const element = textareaRef.current;
    if (!element) return;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const text = content.slice(start, end) || "نص";
    const next = `${content.slice(0, start)}${before}${text}${after}${content.slice(end)}`;
    setContent(next);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + before.length, start + before.length + text.length);
    });
  }

  function addLink() {
    const url = prompt("أدخل الرابط:");
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      toast.error("الرابط يجب أن يبدأ بـ http:// أو https://");
      return;
    }
    wrap(`<a href="${url}">`, "</a>");
  }

  function toggleDestination(id) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function buildPayload(status) {
    const buttons = rows.flatMap((row, rowIndex) =>
      row.filter((button) => button.text.trim()).map((button) => ({ text: button.text.trim(), url: button.url.trim(), row: rowIndex }))
    );
    return {
      title: title.trim(),
      content,
      parse_mode: parseMode,
      media,
      media_type: media.length === 0 ? "none" : mediaType === "album" && media.length < 2 ? "photo" : mediaType,
      buttons,
      poll_question: pollEnabled ? poll.question.trim() : "",
      poll_options: pollEnabled ? poll.options.filter((option) => option.trim()) : [],
      poll_anonymous: poll.anonymous,
      poll_multiple: poll.multiple,
      status,
      scheduled_at: status === "scheduled" ? fromLocalInput(scheduledAt) : undefined,
      destination_ids: selected,
      repeat,
      error_message: "",
    };
  }

  function validate(status) {
    if (!title.trim()) return "أدخل عنواناً للمنشور";
    const hasBody = content.trim() || media.length > 0 || (pollEnabled && poll.question.trim());
    if (!hasBody) return "أضف نصاً أو وسائط أو استطلاعاً";
    if (status !== "draft" && selected.length === 0) return "اختر وجهة نشر واحدة على الأقل";
    if (status === "scheduled" && !scheduledAt) return "حدد موعد النشر";
    if (pollEnabled && poll.options.filter((option) => option.trim()).length < 2) return "الاستطلاع يحتاج خيارين على الأقل";
    return null;
  }

  async function persist(status) {
    const problem = validate(status);
    if (problem) {
      toast.error(problem);
      return null;
    }
    const payload = buildPayload(status);
    if (editId) return base44.entities.Post.update(editId, payload);
    return base44.entities.Post.create(payload);
  }

  async function saveDraft() {
    setSaving(true);
    try {
      await persist("draft");
      toast.success("تم حفظ المسودة");
      navigate({ to: "/posts" });
    } catch (error) {
      toast.error(error.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function schedule() {
    setSaving(true);
    try {
      const record = await persist("scheduled");
      if (record) {
        toast.success("تمت جدولة المنشور");
        navigate({ to: "/calendar" });
      }
    } catch (error) {
      toast.error(error.message || "تعذر الجدولة");
    } finally {
      setSaving(false);
    }
  }

  async function publishNow() {
    setSaving(true);
    try {
      const record = await persist("draft");
      if (!record) return;
      const result = await publish({ data: { postId: record.id } });
      if (result.sent > 0) toast.success(`تم النشر في ${result.sent} وجهة${result.failed ? ` · فشل ${result.failed}` : ""}`);
      else toast.error(result.results?.[0]?.error || "فشل النشر — تحقق من صلاحيات البوت");
      navigate({ to: "/posts" });
    } catch (error) {
      toast.error(error.message || "تعذر النشر");
    } finally {
      setSaving(false);
    }
  }

  async function runAi(action) {
    if (!content.trim()) {
      toast.error("اكتب نصاً أولاً ليستخدمه المساعد");
      return;
    }
    setAiBusy(true);
    try {
      const result = await assist({ data: { action, text: content } });
      if (!result.text) {
        toast.error("لم يُرجع المساعد نتيجة");
        return;
      }
      if (action === "title") setTitle(result.text.split("\n")[0].replace(/^[-•\d.\s]+/, "").slice(0, 120));
      else if (action === "hashtags") setContent(`${content}\n\n${result.text}`);
      else setContent(result.text);
      toast.success("تم التحديث بالمساعد");
    } catch (error) {
      toast.error(error.message || "خدمة الذكاء الاصطناعي غير متاحة");
    } finally {
      setAiBusy(false);
    }
  }

  if (loadingRecord) {
    return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ تحميل المنشور…</div>;
  }

  return (
    <div>
      <PageHeader
        title={editId ? "تعديل منشور" : "محرر المنشورات"}
        subtitle="اكتب منشورك، أضف الوسائط والأزرار، ثم انشر أو جدول"
        icon={PenSquare}
        actions={
          <div className="flex flex-wrap gap-2">
            <button onClick={saveDraft} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-white/5">
              <Save className="h-4 w-4" /> حفظ كمسودة
            </button>
            <button onClick={schedule} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3.5 py-2.5 text-xs font-bold text-primary hover:bg-primary/20">
              <CalendarClock className="h-4 w-4" /> جدولة
            </button>
            <button onClick={publishNow} disabled={saving} className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-primary/25">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} نشر الآن
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="space-y-5 xl:col-span-3">
          <section className="glass-card p-5">
            <label className="mb-2 block text-xs font-semibold text-muted-foreground">عنوان المنشور</label>
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان داخلي للمنشور" maxLength={200} />

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {[
                { icon: Bold, before: "<b>", after: "</b>", title: "عريض" },
                { icon: Italic, before: "<i>", after: "</i>", title: "مائل" },
                { icon: Underline, before: "<u>", after: "</u>", title: "تسطير" },
                { icon: Strikethrough, before: "<s>", after: "</s>", title: "شطب" },
                { icon: EyeOff, before: "<tg-spoiler>", after: "</tg-spoiler>", title: "مخفي" },
                { icon: CheckSquare, before: "<code>", after: "</code>", title: "كود" },
              ].map((tool) => (
                <button key={tool.title} type="button" title={tool.title} onClick={() => wrap(tool.before, tool.after)} className="rounded-lg border border-white/10 p-2 text-muted-foreground hover:text-foreground">
                  <tool.icon className="h-3.5 w-3.5" />
                </button>
              ))}
              <button type="button" title="رابط" onClick={addLink} className="rounded-lg border border-white/10 p-2 text-muted-foreground hover:text-foreground">
                <Link2 className="h-3.5 w-3.5" />
              </button>
              <span className="mx-1 h-5 w-px bg-white/10" />
              <button type="button" onClick={() => setContent(`${content} 😀`)} className="rounded-lg border border-white/10 px-2 py-1.5 text-xs">😀</button>
              <button type="button" onClick={() => setContent(`${content} 🔥`)} className="rounded-lg border border-white/10 px-2 py-1.5 text-xs">🔥</button>
              <button type="button" onClick={() => setContent(`${content} ✅`)} className="rounded-lg border border-white/10 px-2 py-1.5 text-xs">✅</button>
              <select className="mr-auto rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-[11px] text-foreground" value={parseMode} onChange={(e) => setParseMode(e.target.value)}>
                <option value="HTML">HTML</option>
                <option value="MarkdownV2">MarkdownV2</option>
                <option value="none">نص عادي</option>
              </select>
            </div>

            <textarea
              ref={textareaRef}
              className="field mt-3 min-h-[220px] resize-y leading-7"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="اكتب نص المنشور هنا… يمكنك استخدام وسوم HTML مثل <b>عريض</b>"
            />

            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                { label: "تحسين الصياغة", action: "improve" },
                { label: "اقترح عنواناً", action: "title" },
                { label: "هاشتاقات", action: "hashtags" },
                { label: "تصحيح إملائي", action: "fix" },
                { label: "تلخيص", action: "summarize" },
              ].map((item) => (
                <button
                  key={item.action}
                  type="button"
                  onClick={() => runAi(item.action)}
                  disabled={aiBusy}
                  className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent-foreground/90 hover:bg-accent/20 disabled:opacity-50"
                >
                  <Sparkles className="h-3 w-3" /> {item.label}
                </button>
              ))}
            </div>
          </section>

          <section className="glass-card p-5">
            <h2 className="mb-3 font-heading text-sm font-bold text-foreground">الوسائط</h2>
            <MediaUploader
              media={media}
              mediaType={mediaType}
              onChange={(nextMedia, nextType) => {
                setMedia(nextMedia);
                setMediaType(nextType);
              }}
            />
          </section>

          <section className="glass-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-foreground">الأزرار التفاعلية</h2>
              <button type="button" onClick={() => setRows(rows.length ? rows : [[{ text: "", url: "" }]])} className="text-[11px] font-semibold text-primary">
                {rows.length ? "" : "تفعيل الأزرار"}
              </button>
            </div>
            <ButtonsBuilder rows={rows} onChange={setRows} />
          </section>

          <section className="glass-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-foreground">استطلاع رأي</h2>
              <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <input type="checkbox" checked={pollEnabled} onChange={(e) => setPollEnabled(e.target.checked)} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
                تضمين استطلاع
              </label>
            </div>
            {pollEnabled ? <PollBuilder poll={poll} onChange={setPoll} /> : <p className="text-[11px] text-muted-foreground">يمكنك إرسال استطلاع حقيقي عبر Telegram بدل المنشور النصي.</p>}
          </section>
        </div>

        <div className="space-y-5 xl:col-span-2">
          <div className="glass-card p-5">
            <h2 className="mb-3 font-heading text-sm font-bold text-foreground">وجهات النشر</h2>
            {destinations.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">لا توجد وجهات متاحة — أضف قناة واربطها ببوت أولاً.</p>
            ) : (
              <div className="max-h-56 space-y-1.5 overflow-y-auto pl-1">
                {destinations.map((destination) => (
                  <label key={destination.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-2.5 py-2 text-xs hover:bg-white/5">
                    <input type="checkbox" checked={selected.includes(destination.id)} onChange={() => toggleDestination(destination.id)} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
                    <span className="flex-1 truncate text-foreground/90">{destination.title}</span>
                    <span className="text-[10px] text-muted-foreground">{destination.type === "channel" ? "قناة" : "مجموعة"}</span>
                  </label>
                ))}
              </div>
            )}
            <p className="mt-2 text-[11px] text-muted-foreground">تم اختيار {selected.length} وجهة</p>
          </div>

          <div className="glass-card p-5">
            <h2 className="mb-3 font-heading text-sm font-bold text-foreground">الجدولة</h2>
            <label className="mb-1.5 block text-[11px] font-semibold text-muted-foreground">موعد النشر (توقيتك المحلي)</label>
            <input type="datetime-local" className="field" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
            <label className="mb-1.5 mt-3 block text-[11px] font-semibold text-muted-foreground">التكرار</label>
            <select className="field" value={repeat} onChange={(e) => setRepeat(e.target.value)}>
              <option value="none">بدون تكرار</option>
              <option value="daily">يومي</option>
              <option value="weekly">أسبوعي</option>
              <option value="monthly">شهري</option>
            </select>
          </div>

          <TelegramPreview title={title} content={content} media={media} mediaType={mediaType} rows={rows} poll={pollEnabled ? poll : null} />
        </div>
      </div>
    </div>
  );
}