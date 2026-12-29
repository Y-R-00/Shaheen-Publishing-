import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { TrendingUp, Download, Loader2, Send, CalendarDays, AlertTriangle, Radio } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, StatCard } from "@/components/ui-shared/PageBits";
import { PublishingChart, ChannelPerformanceChart } from "@/components/dashboard/Charts";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/analytics")({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const [stats, setStats] = useState({ published: 0, scheduled: 0, failed: 0, drafts: 0, destinations: 0, polls: 0 });
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [published, scheduled, failed, drafts, destinations, posts, logResult] = await Promise.all([
          base44.entities.Post.count({ status: "published" }),
          base44.entities.Post.count({ status: "scheduled" }),
          base44.entities.Post.count({ status: "failed" }),
          base44.entities.Post.count({ status: "draft" }),
          base44.entities.Destination.count({}),
          base44.entities.Post.list({ limit: 300 }),
          base44.entities.PublishLog.list({ sort: "-created_date", limit: 300 }),
        ]);
        const postItems = Array.isArray(posts) ? posts : posts.items || [];
        setStats({
          published,
          scheduled,
          failed,
          drafts,
          destinations,
          polls: postItems.filter((post) => post.poll_question).length,
        });
        setLogs(Array.isArray(logResult) ? logResult : logResult.items || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const daily = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toDateString();
      const published = logs.filter((log) => log.status === "success" && new Date(log.created_date).toDateString() === key).length;
      const failed = logs.filter((log) => log.status === "failed" && new Date(log.created_date).toDateString() === key).length;
      days.push({ day: date.toLocaleDateString("ar-JO", { weekday: "short" }), published, failed });
    }
    return days;
  }, [logs]);

  const channelPerformance = useMemo(() => {
    const map = {};
    logs.forEach((log) => {
      const name = log.destination_title || "غير معروف";
      map[name] = (map[name] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, posts]) => ({ name: name.length > 12 ? `${name.slice(0, 12)}…` : name, posts }))
      .sort((a, b) => b.posts - a.posts)
      .slice(0, 6);
  }, [logs]);

  const successRate = useMemo(() => {
    if (!logs.length) return 0;
    return Math.round((logs.filter((log) => log.status === "success").length / logs.length) * 100);
  }, [logs]);

  function exportCsv() {
    if (!logs.length) return toast.error("لا توجد سجلات للتصدير");
    const header = ["المنشور", "الوجهة", "المعرّف", "الحالة", "الخطأ", "التاريخ"];
    const rows = logs.map((log) => [log.post_title, log.destination_title, log.destination_chat_id, log.status, log.error || "", log.created_date]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `shaheen-publish-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="التحليلات والتقارير"
        subtitle="مؤشرات حقيقية من سجلات النشر — لا مشاهدات لا يوفرها Telegram API"
        icon={TrendingUp}
        actions={
          <button onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-white/5">
            <Download className="h-4 w-4" /> تصدير CSV
          </button>
        }
      />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="منشورات منشورة" value={stats.published} icon={Send} tone="emerald" />
            <StatCard label="منشورات مجدولة" value={stats.scheduled} icon={CalendarDays} tone="primary" />
            <StatCard label="منشورات فاشلة" value={stats.failed} icon={AlertTriangle} tone="rose" />
            <StatCard label="مسودات" value={stats.drafts} icon={Send} tone="cyan" />
            <StatCard label="الوجهات المرتبطة" value={stats.destinations} icon={Radio} tone="accent" />
            <StatCard label="معدل نجاح النشر" value={`${successRate}%`} hint={`${logs.length} محاولة نشر`} icon={TrendingUp} tone="amber" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="glass-card p-5">
              <h2 className="mb-4 font-heading text-base font-bold text-foreground">النشر خلال 7 أيام</h2>
              <PublishingChart data={daily} />
            </div>
            <div className="glass-card p-5">
              <h2 className="mb-4 font-heading text-base font-bold text-foreground">أكثر الوجهات نشاطاً</h2>
              {channelPerformance.length ? <ChannelPerformanceChart data={channelPerformance} /> : <p className="text-xs text-muted-foreground">لا توجد بيانات نشر بعد.</p>}
            </div>
          </div>

          <div className="panel mt-6 overflow-hidden">
            <div className="border-b border-white/10 px-4 py-3">
              <h2 className="font-heading text-sm font-bold text-foreground">سجل عمليات النشر</h2>
            </div>
            {logs.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">لا توجد عمليات نشر مسجلة بعد.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {logs.slice(0, 30).map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                    <span className="min-w-0 flex-1 truncate text-foreground/90">{log.post_title}</span>
                    <span className="text-muted-foreground">{log.destination_title}</span>
                    <span className={log.status === "success" ? "text-emerald-300" : "text-rose-300"}>{log.status === "success" ? "نجح" : "فشل"}</span>
                    <span className="text-[10px] text-muted-foreground">{formatDateTime(log.created_date)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}