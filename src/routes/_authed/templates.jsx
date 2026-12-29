import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Layers, Plus, Trash2, Copy, Loader2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, EmptyState } from "@/components/ui-shared/PageBits";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/templates")({
  component: TemplatesPage,
});

const TYPE_LABEL = { post: "منشور", buttons: "أزرار", poll: "استطلاع" };

function TemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [templatesResult, postsResult] = await Promise.all([
        base44.entities.Template.list({ sort: "-created_date", limit: 100 }),
        base44.entities.Post.list({ sort: "-created_date", limit: 100 }),
      ]);
      setTemplates(Array.isArray(templatesResult) ? templatesResult : templatesResult.items || []);
      setPosts(Array.isArray(postsResult) ? postsResult : postsResult.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveFromPost(event) {
    event.preventDefault();
    const post = posts.find((item) => item.id === sourceId);
    if (!post) return toast.error("اختر منشوراً");
    setSaving(true);
    try {
      await base44.entities.Template.create({
        name: name.trim() || post.title,
        type: post.poll_question ? "poll" : post.buttons?.length ? "buttons" : "post",
        category: category.trim(),
        payload: {
          content: post.content,
          parse_mode: post.parse_mode,
          media: post.media,
          media_type: post.media_type,
          buttons: post.buttons,
          poll_question: post.poll_question,
          poll_options: post.poll_options,
          poll_anonymous: post.poll_anonymous,
          poll_multiple: post.poll_multiple,
        },
      });
      toast.success("تم حفظ القالب");
      setOpen(false);
      setName("");
      setCategory("");
      setSourceId("");
      await load();
    } catch (error) {
      toast.error(error.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function applyTemplate(template) {
    const payload = template.payload || {};
    const record = await base44.entities.Post.create({
      title: template.name,
      content: payload.content || "",
      parse_mode: payload.parse_mode || "HTML",
      media: payload.media || [],
      media_type: payload.media_type || "none",
      buttons: payload.buttons || [],
      poll_question: payload.poll_question || "",
      poll_options: payload.poll_options || [],
      poll_anonymous: payload.poll_anonymous !== false,
      poll_multiple: !!payload.poll_multiple,
      status: "draft",
      destination_ids: [],
    });
    toast.success("تم إنشاء مسودة من القالب");
    navigate({ to: "/composer", search: { post: record.id } });
  }

  async function duplicate(template) {
    await base44.entities.Template.create({ name: `${template.name} (نسخة)`, type: template.type, category: template.category, payload: template.payload });
    toast.success("تم نسخ القالب");
    await load();
  }

  async function remove(template) {
    if (!confirm(`حذف القالب «${template.name}»؟`)) return;
    await base44.entities.Template.delete(template.id);
    toast.success("تم الحذف");
    await load();
  }

  return (
    <div>
      <PageHeader
        title="مكتبة القوالب"
        subtitle="احفظ منشوراتك وأزرارك واستطلاعاتك وأعد استخدامها"
        icon={Layers}
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25">
                <Plus className="h-4 w-4" /> قالب من منشور
              </button>
            </DialogTrigger>
            <DialogContent className="border-white/10 bg-[hsl(222_44%_7%)] sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-right font-heading">حفظ قالب جديد</DialogTitle>
              </DialogHeader>
              <form onSubmit={saveFromPost} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">المنشور المصدر</label>
                  <select className="field" value={sourceId} onChange={(e) => setSourceId(e.target.value)} required>
                    <option value="">اختر منشوراً</option>
                    {posts.map((post) => <option key={post.id} value={post.id}>{post.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">اسم القالب</label>
                  <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="قالب إعلان أسبوعي" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">التصنيف</label>
                  <input className="field" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="تسويق / أخبار / دعم" />
                </div>
                <button type="submit" disabled={saving} className="brand-gradient flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ القالب
                </button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
      ) : templates.length === 0 ? (
        <EmptyState icon={Layers} title="لا توجد قوالب" description="احفظ منشوراً كقالب لإعادة استخدامه بسرعة في منشوراتك القادمة." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <div key={template.id} className="glass-card p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-heading text-sm font-bold text-foreground">{template.name}</p>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-muted-foreground">{TYPE_LABEL[template.type] || template.type}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{template.payload?.content || template.payload?.poll_question || "قالب أزرار"}</p>
              <p className="mt-2 text-[10px] text-muted-foreground">{template.category ? `${template.category} · ` : ""}{formatDateTime(template.created_date)}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button onClick={() => applyTemplate(template)} className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-[11px] font-semibold text-primary">
                  <Wand2 className="h-3.5 w-3.5" /> استخدام
                </button>
                <button onClick={() => duplicate(template)} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-foreground"><Copy className="h-3.5 w-3.5" /></button>
                <button onClick={() => remove(template)} className="rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}