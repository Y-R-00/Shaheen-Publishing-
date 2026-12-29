import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Bot, Radio, Send, CalendarDays, AlertTriangle, Users, Sparkles, ArrowLeft, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { PageHeader, StatCard, StatusPill, EmptyState } from "@/components/ui-shared/PageBits";
import { PublishingChart, ChannelPerformanceChart } from "@/components/dashboard/Charts";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/")({
  component: DashboardPage,
});

function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [recent, setRecent] = useState([]);
  const [bots, setBots] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [botsCount, destinationsCount, published, scheduled, failed, subscribers, botList, logList, postList] = await Promise.all([
          base44.entities.TelegramBot.count({}),
          base44.entities.Destination.count({}),
          base44.entities.Post.count({ status: "published" }),
          base44.entities.Post.count({ status: "scheduled" }),
          base44.entities.Post.count({ status: "failed" }),
          base44.entities.Subscriber.count({}),
          base44.entities.TelegramBot.list({ limit: 50 }),
          base44.entities.PublishLog.list({ sort: "-created_date", limit: 300 }),
          base44.entities.Post.list({ sort: "-created_date", limit: 5 }),
        ]);
        setStats({ botsCount, destinationsCount, published, scheduled, failed, subscribers });
        setBots(Array.isArray(botList) ? botList : botList.items || []);
        setLogs(Array.isArray(logList) ? logList : logList.items || []);
        setRecent(Array.isArray(postList) ? postList : postList.items || []);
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
      days.push({
        day: date.toLocaleDateString("ar-JO", { weekday: "short" }),
        published: logs.filter((log) => log.status === "success" && new Date(log.created_date).toDateString() === key).length,
        failed: logs.filter((log) => log.status === "failed" && new Date(log.created_date).toDateString() === key).length,
      });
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
      .slice(0, 5);
  }, [logs]);

  const services = [
    { name: "Telegram Bot API", status: bots.length === 0 ? "لا يوجد بوت مرتبط" : bots.some((bot) => bot.status === "error") ? "بوت به خطأ" : "متصل", ok: bots.length > 0 && !bots.some((bot) => bot.status === "error") },
    { name: "قاعدة البيانات", status: "متصلة", ok: true },
    { name: "سجل النشر", status: `${logs.length} عملية مسجلة`, ok: true },
    { name: "عامل الجدولة", status: stats?.scheduled ? `${stats.scheduled} مهمة بالانتظار` : "لا مهام معلّقة", ok: true },
  ];

  if (loading || !stats) {
    return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ تحميل لوحة التحكم…</div>;
  }

  return (
    <div>
      <PageHeader
        title="لوحة التحكم"
        subtitle="نظرة شاملة على بوتاتك وقنواتك وأداء النشر"
        icon={Sparkles}
        actions={
          <Link to="/composer" className="brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25 transition hover:brightness-110">
            منشور جديد
            <ArrowLeft className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="البوتات المتصلة" value={stats.botsCount} icon={Bot} tone="primary" />
        <StatCard label="القنوات والمجموعات" value={stats.destinationsCount} icon={Radio} tone="accent" />
        <StatCard label="منشورات منشورة" value={stats.published} icon={Send} tone="emerald" />
        <StatCard label="منشورات مجدولة" value={stats.scheduled} icon={CalendarDays} tone="cyan" />
        <StatCard label="منشورات فاشلة" value={stats.failed} icon={AlertTriangle} tone="rose" />
        <StatCard label="إجمالي المشتركين" value={stats.subscribers} icon={Users} tone="amber" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="glass-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">النشر اليومي</h2>
              <p className="text-xs text-muted-foreground">آخر 7 أيام</p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-primary" /> ناجح</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-accent" /> فاشل</span>
            </div>
          </div>
          <PublishingChart data={daily} />
        </div>

        <div className="glass-card p-5">
          <h2 className="font-heading text-base font-bold text-foreground">حالة الخدمات</h2>
          <p className="text-xs text-muted-foreground">مراقبة مباشرة للمكونات</p>
          <ul className="mt-4 space-y-3">
            {services.map((service) => (
              <li key={service.name} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                <span className="text-sm text-foreground/90">{service.name}</span>
                <span className={`flex items-center gap-2 text-[11px] font-semibold ${service.ok ? "text-emerald-300" : "text-amber-300"}`}>
                  <i className={`h-2 w-2 rounded-full ${service.ok ? "animate-pulse bg-emerald-400" : "bg-amber-400"}`} />
                  {service.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="glass-card p-5 lg:col-span-3">
          <h2 className="mb-4 font-heading text-base font-bold text-foreground">أداء الوجهات</h2>
          {channelPerformance.length ? <ChannelPerformanceChart data={channelPerformance} /> : <p className="py-10 text-center text-xs text-muted-foreground">لا توجد بيانات نشر بعد — ابدأ بنشر أول منشور.</p>}
        </div>

        <div className="glass-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-foreground">آخر المنشورات</h2>
            <Link to="/posts" className="text-[11px] font-semibold text-primary hover:underline">عرض الكل</Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState icon={Send} title="لا منشورات بعد" description="أنشئ أول منشور من المحرر." />
          ) : (
            <ul className="space-y-2.5">
              {recent.map((post) => (
                <li key={post.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-semibold text-foreground">{post.title}</p>
                    <StatusPill status={post.status} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{post.destination_ids?.length || 0} وجهة</span>
                    <span>{formatDateTime(post.scheduled_at || post.published_at || post.created_date)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}