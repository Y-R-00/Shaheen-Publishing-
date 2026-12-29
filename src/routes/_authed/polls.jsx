import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Vote, Plus, Trash2, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, EmptyState, StatusPill } from "@/components/ui-shared/PageBits";
import { publishPost } from "@/lib/server-fns";
import { formatDateTime, fromLocalInput } from "@/lib/format";

export const Route = createFileRoute("/_authed/polls")({
  component: PollsPage,
});

function PollsPage() {
  const [polls, setPolls] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(null);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [anonymous, setAnonymous] = useState(true);
  const [multiple, setMultiple] = useState(false);
  const [selected, setSelected] = useState([]);
  const [scheduledAt, setScheduledAt] = useState("");

  const publish = useServerFn(publishPost);

  async function load() {
    setLoading(true);
    try {
      const [postsResult, destResult] = await Promise.all([
        base44.entities.Post.list({ sort: "-created_date", limit: 200 }),
        base44.entities.Destination.list({ limit: 100 }),
      ]);
      const posts = Array.isArray(postsResult) ? postsResult : postsResult.items || [];
      const dests = Array.isArray(destResult) ? destResult : destResult.items || [];
      setPolls(posts.filter((post) => post.poll_question));
      setDestinations(dests);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function toggleDestination(id) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  async function createPoll(publishNow) {
    const cleanOptions = options.filter((option) => option.trim());
    if (!question.trim()) return toast.error("اكتب سؤال الاستطلاع");
    if (cleanOptions.length < 2) return toast.error("أضف خيارين على الأقل");
    if (selected.length === 0) return toast.error("اختر وجهة واحدة على الأقل");
    setSaving(true);
    try {
      const record = await base44.entities.Post.create({
        title: `استطلاع: ${question.trim().slice(0, 60)}`,
        content: "",
        poll_question: question.trim(),
        poll_options: cleanOptions,
        poll_anonymous: anonymous,
        poll_multiple: multiple,
        destination_ids: selected,
        status: scheduledAt ? "scheduled" : "draft",
        scheduled_at: scheduledAt ? fromLocalInput(scheduledAt) : undefined,
      });
      if (publishNow) {
        const result = await publish({ data: { postId: record.id } });
        if (result.sent > 0) toast.success(`تم إرسال الاستطلاع إلى ${result.sent} وجهة`);
        else toast.error(result.results?.[0]?.error || "فشل إرسال الاستطلاع");
      } else if (scheduledAt) {
        toast.success("تمت جدولة الاستطلاع");
      } else {
        toast.success("تم حفظ الاستطلاع");
      }
      setQuestion("");
      setOptions(["", ""]);
      setSelected([]);
      setScheduledAt("");
      await load();
    } catch (error) {
      toast.error(error.message || "تعذر إنشاء الاستطلاع");
    } finally {
      setSaving(false);
    }
  }

  async function sendExisting(post) {
    setBusy(post.id);
    try {
      const result = await publish({ data: { postId: post.id } });
      if (result.sent > 0) toast.success(`تم الإرسال إلى ${result.sent} وجهة`);
      else toast.error(result.results?.[0]?.error || "فشل الإرسال");
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function remove(post) {
    if (!confirm("حذف الاستطلاع؟")) return;
    await base44.entities.Post.delete(post.id);
    toast.success("تم الحذف");
    await load();
  }

  return (
    <div>
      <PageHeader title="استطلاعات الرأي" subtitle="أنشئ استطلاعات حقيقية عبر Telegram Bot API (sendPoll)" icon={Vote} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <section className="glass-card p-5 xl:col-span-2">
          <h2 className="mb-3 font-heading text-sm font-bold text-foreground">استطلاع جديد</h2>
          <label className="mb-1.5 block text-[11px] font-semibold text-muted-foreground">السؤال</label>
          <input className="field" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="ما رأيك في المحتوى الجديد؟" maxLength={300} />

          <label className="mb-1.5 mt-3 block text-[11px] font-semibold text-muted-foreground">الخيارات</label>
          <div className="space-y-2">
            {options.map((option, index) => (
              <div key={index} className="flex gap-2">
                <input className="field py-2 text-sm" value={option} onChange={(e) => setOptions(options.map((item, i) => (i === index ? e.target.value : item)))} placeholder={`الخيار ${index + 1}`} maxLength={100} />
                <button onClick={() => setOptions(options.filter((_, i) => i !== index))} disabled={options.length <= 2} className="rounded-lg border border-rose-500/30 px-2 text-rose-300 disabled:opacity-40">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <button onClick={() => setOptions([...options, ""])} disabled={options.length >= 10} className="inline-flex items-center gap-1 rounded-lg border border-dashed border-white/20 px-3 py-1.5 text-[11px] text-muted-foreground disabled:opacity-40">
              <Plus className="h-3.5 w-3.5" /> خيار
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-foreground/90">
            <label className="flex items-center gap-2"><input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="h-4 w-4 accent-[hsl(217_91%_60%)]" /> مجهول</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={multiple} onChange={(e) => setMultiple(e.target.checked)} className="h-4 w-4 accent-[hsl(217_91%_60%)]" /> إجابات متعددة</label>
          </div>

          <label className="mb-1.5 mt-3 block text-[11px] font-semibold text-muted-foreground">الوجهات</label>
          <div className="max-h-40 space-y-1 overflow-y-auto pl-1">
            {destinations.map((destination) => (
              <label key={destination.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] hover:bg-white/5">
                <input type="checkbox" checked={selected.includes(destination.id)} onChange={() => toggleDestination(destination.id)} className="h-3.5 w-3.5 accent-[hsl(217_91%_60%)]" />
                <span className="truncate text-foreground/90">{destination.title}</span>
              </label>
            ))}
            {destinations.length === 0 ? <p className="text-[11px] text-muted-foreground">أضف وجهة أولاً.</p> : null}
          </div>

          <label className="mb-1.5 mt-3 block text-[11px] font-semibold text-muted-foreground">موعد النشر (اختياري)</label>
          <input type="datetime-local" className="field" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />

          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => createPoll(true)} disabled={saving} className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white disabled:opacity-60">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} إرسال الآن
            </button>
            <button onClick={() => createPoll(false)} disabled={saving} className="rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-white/5">
              {scheduledAt ? "جدولة" : "حفظ"}
            </button>
          </div>
        </section>

        <section className="xl:col-span-3">
          <h2 className="mb-3 font-heading text-sm font-bold text-foreground">الاستطلاعات ({polls.length})</h2>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
          ) : polls.length === 0 ? (
            <EmptyState icon={Vote} title="لا توجد استطلاعات" description="أنشئ أول استطلاع من النموذج المجاور." />
          ) : (
            <div className="space-y-2.5">
              {polls.map((post) => (
                <div key={post.id} className="panel p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-heading text-sm font-bold text-foreground">{post.poll_question}</p>
                    <StatusPill status={post.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(post.poll_options || []).map((option, index) => (
                      <span key={index} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] text-foreground/80">{option}</span>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    <span>{post.poll_anonymous ? "مجهول" : "علني"}</span>
                    <span>{post.poll_multiple ? "متعدد الإجابات" : "إجابة واحدة"}</span>
                    <span>{post.destination_ids?.length || 0} وجهة</span>
                    {post.scheduled_at ? <span>الموعد: {formatDateTime(post.scheduled_at)}</span> : null}
                  </div>
                  <div className="mt-3 flex gap-1.5">
                    <button onClick={() => sendExisting(post)} disabled={busy === post.id} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300">
                      {busy === post.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} إرسال
                    </button>
                    <button onClick={() => remove(post)} className="rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}