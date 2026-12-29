import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { FileText, Plus, Play, Copy, Trash2, CalendarX, Loader2, RefreshCw, Search, PenSquare } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, EmptyState, StatusPill } from "@/components/ui-shared/PageBits";
import { publishPost, runScheduler } from "@/lib/server-fns";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/posts")({
  component: PostsPage,
});

const TABS = [
  { key: "all", label: "الكل" },
  { key: "draft", label: "مسودات" },
  { key: "scheduled", label: "مجدولة" },
  { key: "published", label: "منشورة" },
  { key: "failed", label: "فاشلة" },
];

function PostsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(null);
  const [running, setRunning] = useState(false);

  const publish = useServerFn(publishPost);
  const runDue = useServerFn(runScheduler);

  async function load() {
    setLoading(true);
    try {
      const result = await base44.entities.Post.list({ sort: "-created_date", limit: 200 });
      setPosts(Array.isArray(result) ? result : result.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      posts.filter((post) => {
        const matchesTab = tab === "all" || post.status === tab;
        const matchesQuery = !query || (post.title || "").toLowerCase().includes(query.toLowerCase());
        return matchesTab && matchesQuery;
      }),
    [posts, tab, query]
  );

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

  async function handleScheduler() {
    setRunning(true);
    try {
      const result = await runDue();
      toast.success(result.processed ? `تمت معالجة ${result.processed} مهمة مستحقة` : "لا توجد مهام مستحقة الآن");
      await load();
    } finally {
      setRunning(false);
    }
  }

  async function cancel(post) {
    await base44.entities.Post.update(post.id, { status: "cancelled" });
    toast.success("تم إلغاء الجدولة");
    await load();
  }

  async function duplicate(post) {
    const { id, created_date, updated_date, created_by_id, ...rest } = post;
    await base44.entities.Post.create({ ...rest, title: `${post.title} (نسخة)`, status: "draft", scheduled_at: undefined, published_at: undefined });
    toast.success("تم استنساخ المنشور");
    await load();
  }

  async function remove(post) {
    if (!confirm(`حذف «${post.title}»؟`)) return;
    await base44.entities.Post.delete(post.id);
    toast.success("تم الحذف");
    await load();
  }

  return (
    <div>
      <PageHeader
        title="المنشورات"
        subtitle="إدارة المسودات والمجدولة والمنشورة"
        icon={FileText}
        actions={
          <div className="flex flex-wrap gap-2">
            <button onClick={handleScheduler} disabled={running} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-white/5">
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} تشغيل المستحق
            </button>
            <Link to="/composer" className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-primary/25">
              <Plus className="h-4 w-4" /> منشور جديد
            </Link>
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${tab === item.key ? "border-primary/50 bg-primary/15 text-primary" : "border-white/10 text-muted-foreground hover:text-foreground"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 lg:max-w-xs">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input className="field pr-10" placeholder="ابحث في المنشورات…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title="لا توجد منشورات" description="ابدأ بإنشاء منشور جديد واختر وجهاته وموعد نشره." action={<Link to="/composer" className="brand-gradient rounded-xl px-4 py-2 text-xs font-bold text-white">إنشاء منشور</Link>} />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((post) => (
            <div key={post.id} className="panel flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-heading text-sm font-bold text-foreground">{post.title}</p>
                  <StatusPill status={post.status} />
                  {post.poll_question ? <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] text-accent">استطلاع</span> : null}
                  {post.buttons?.length ? <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-muted-foreground">{post.buttons.length} زر</span> : null}
                </div>
                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{post.content || post.poll_question || "بدون نص"}</p>
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                  <span>{post.destination_ids?.length || 0} وجهة</span>
                  {post.scheduled_at ? <span>الموعد: {formatDateTime(post.scheduled_at)}</span> : null}
                  {post.published_at ? <span>نُشر: {formatDateTime(post.published_at)}</span> : null}
                  {post.repeat && post.repeat !== "none" ? <span>تكرار: {post.repeat}</span> : null}
                  {post.error_message ? <span className="text-rose-300">{post.error_message}</span> : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {post.status !== "published" && (
                  <button onClick={() => handlePublish(post)} disabled={busy === post.id} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20">
                    {busy === post.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />} نشر
                  </button>
                )}
                <Link to="/composer" search={{ post: post.id }} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
                  <PenSquare className="h-3.5 w-3.5" /> تعديل
                </Link>
                <button onClick={() => duplicate(post)} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
                  <Copy className="h-3.5 w-3.5" /> استنساخ
                </button>
                {post.status === "scheduled" && (
                  <button onClick={() => cancel(post)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/10">
                    <CalendarX className="h-3.5 w-3.5" /> إلغاء
                  </button>
                )}
                <button onClick={() => remove(post)} className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/10">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}