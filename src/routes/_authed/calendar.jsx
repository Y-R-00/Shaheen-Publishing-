import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Play, Plus, CalendarX } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, EmptyState, StatusPill } from "@/components/ui-shared/PageBits";
import { publishPost, runScheduler } from "@/lib/server-fns";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/calendar")({
  component: CalendarPage,
});

const WEEK_DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

function monthMatrix(year, month) {
  const first = new Date(year, month, 1);
  const startOffset = first.getDay(); // 0=Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function CalendarPage() {
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);
  const [busy, setBusy] = useState(null);

  const publish = useServerFn(publishPost);
  const runDue = useServerFn(runScheduler);

  async function load() {
    setLoading(true);
    try {
      const result = await base44.entities.Post.list({ sort: "scheduled_at", limit: 300 });
      const items = Array.isArray(result) ? result : result.items || [];
      setPosts(items.filter((post) => post.scheduled_at));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const cells = useMemo(() => monthMatrix(cursor.year, cursor.month), [cursor]);

  const byDay = useMemo(() => {
    const map = {};
    posts.forEach((post) => {
      const date = new Date(post.scheduled_at);
      if (date.getFullYear() !== cursor.year || date.getMonth() !== cursor.month) return;
      const key = date.getDate();
      map[key] = map[key] || [];
      map[key].push(post);
    });
    return map;
  }, [posts, cursor]);

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString("ar-JO", { month: "long", year: "numeric" });

  function shiftMonth(delta) {
    setSelectedDay(null);
    setCursor((prev) => {
      const date = new Date(prev.year, prev.month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  }

  async function handlePublish(post) {
    setBusy(post.id);
    try {
      const result = await publish({ data: { postId: post.id } });
      if (result.sent > 0) toast.success(`تم النشر في ${result.sent} وجهة`);
      else toast.error(result.results?.[0]?.error || "فشل النشر");
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function cancel(post) {
    await base44.entities.Post.update(post.id, { status: "cancelled" });
    toast.success("تم إلغاء الجدولة");
    await load();
  }

  const dayPosts = selectedDay ? byDay[selectedDay] || [] : [];

  return (
    <div>
      <PageHeader
        title="التقويم والجدولة"
        subtitle="نظرة شهرية على منشوراتك المجدولة"
        icon={CalendarDays}
        actions={
          <div className="flex flex-wrap gap-2">
            <button onClick={async () => { const r = await runDue(); toast.success(r.processed ? `تمت معالجة ${r.processed} مهمة` : "لا توجد مهام مستحقة"); await load(); }} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-white/5">
              <Play className="h-4 w-4" /> تشغيل المستحق
            </button>
            <Link to="/composer" className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-primary/25">
              <Plus className="h-4 w-4" /> منشور جديد
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-4">
        <div className="glass-card p-4 xl:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <button onClick={() => shiftMonth(-1)} className="rounded-lg border border-white/10 p-1.5 text-muted-foreground hover:text-foreground"><ChevronRight className="h-4 w-4" /></button>
            <h2 className="font-heading text-sm font-bold text-foreground">{monthLabel}</h2>
            <button onClick={() => shiftMonth(1)} className="rounded-lg border border-white/10 p-1.5 text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-muted-foreground">
            {WEEK_DAYS.map((day) => <span key={day} className="py-1">{day}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((date, index) => {
              if (!date) return <div key={`empty-${index}`} className="min-h-[74px] rounded-lg border border-transparent" />;
              const dayPostsList = byDay[date.getDate()] || [];
              const isToday = date.toDateString() === today.toDateString();
              return (
                <button
                  key={date.toISOString()}
                  onClick={() => setSelectedDay(date.getDate())}
                  className={`min-h-[74px] rounded-lg border p-1.5 text-right transition ${selectedDay === date.getDate() ? "border-primary/60 bg-primary/10" : "border-white/10 bg-white/[0.02] hover:border-white/25"}`}
                >
                  <span className={`text-[11px] font-bold ${isToday ? "text-primary" : "text-foreground/80"}`}>{date.getDate()}</span>
                  <div className="mt-1 space-y-0.5">
                    {dayPostsList.slice(0, 2).map((post) => (
                      <span key={post.id} className={`block truncate rounded px-1 py-0.5 text-[9px] ${post.status === "published" ? "bg-emerald-500/20 text-emerald-200" : post.status === "failed" ? "bg-rose-500/20 text-rose-200" : "bg-primary/20 text-primary"}`}>
                        {post.title}
                      </span>
                    ))}
                    {dayPostsList.length > 2 ? <span className="block text-[9px] text-muted-foreground">+{dayPostsList.length - 2}</span> : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="glass-card p-4">
          <h2 className="mb-3 font-heading text-sm font-bold text-foreground">
            {selectedDay ? `منشورات ${selectedDay} ${monthLabel}` : "اختر يوماً من التقويم"}
          </h2>
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> جارٍ التحميل…</div>
          ) : !selectedDay ? (
            <p className="text-[11px] text-muted-foreground">اضغط على أي يوم لعرض المنشورات المجدولة فيه.</p>
          ) : dayPosts.length === 0 ? (
            <EmptyState icon={CalendarDays} title="لا منشورات" description="لا توجد منشورات مجدولة في هذا اليوم." />
          ) : (
            <div className="space-y-2">
              {dayPosts.map((post) => (
                <div key={post.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-xs font-semibold text-foreground">{post.title}</p>
                    <StatusPill status={post.status} />
                  </div>
                  <p className="mt-1 text-[10px] text-muted-foreground">{formatDateTime(post.scheduled_at)}</p>
                  <div className="mt-2 flex gap-1.5">
                    {post.status !== "published" && (
                      <button onClick={() => handlePublish(post)} disabled={busy === post.id} className="rounded-md border border-emerald-500/30 px-2 py-1 text-[10px] font-semibold text-emerald-300">
                        {busy === post.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "نشر"}
                      </button>
                    )}
                    <button onClick={() => cancel(post)} className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-semibold text-muted-foreground">
                      <CalendarX className="h-3 w-3" />
                    </button>
                    <Link to="/composer" search={{ post: post.id }} className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-semibold text-foreground">تعديل</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}