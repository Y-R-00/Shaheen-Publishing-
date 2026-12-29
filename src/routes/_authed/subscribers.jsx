import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Users, Plus, Trash2, Loader2, Search, Ban, ShieldOff, Pencil } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, EmptyState, StatusPill } from "@/components/ui-shared/PageBits";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/subscribers")({
  component: SubscribersPage,
});

function SubscribersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ telegram_id: "", full_name: "", username: "" });
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const result = await base44.entities.Subscriber.list({ sort: "-created_date", limit: 300 });
      setItems(Array.isArray(result) ? result : result.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          !query ||
          (item.full_name || "").includes(query) ||
          (item.username || "").toLowerCase().includes(query.toLowerCase()) ||
          (item.telegram_id || "").includes(query)
      ),
    [items, query]
  );

  async function add(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await base44.entities.Subscriber.create({ ...form, status: "active", joined_at: new Date().toISOString() });
      toast.success("تم إضافة المشترك");
      setOpen(false);
      setForm({ telegram_id: "", full_name: "", username: "" });
      await load();
    } catch (error) {
      toast.error(error.message || "تعذر الإضافة");
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(item, status) {
    await base44.entities.Subscriber.update(item.id, { status });
    toast.success(status === "banned" ? "تم الحظر" : status === "muted" ? "تم الكتم" : "تم التنشيط");
    await load();
  }

  async function editNotes(item) {
    const notes = prompt("ملاحظات إدارية:", item.notes || "");
    if (notes === null) return;
    await base44.entities.Subscriber.update(item.id, { notes });
    toast.success("تم حفظ الملاحظات");
    await load();
  }

  async function remove(item) {
    if (!confirm("حذف المشترك؟")) return;
    await base44.entities.Subscriber.delete(item.id);
    await load();
  }

  return (
    <div>
      <PageHeader
        title="المشتركون والأعضاء"
        subtitle="إدارة المستخدمين وحالاتهم وملاحظاتهم"
        icon={Users}
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25">
                <Plus className="h-4 w-4" /> إضافة مشترك
              </button>
            </DialogTrigger>
            <DialogContent className="border-white/10 bg-[hsl(222_44%_7%)] sm:max-w-md">
              <DialogHeader><DialogTitle className="text-right font-heading">مشترك جديد</DialogTitle></DialogHeader>
              <form onSubmit={add} className="space-y-3">
                <input className="field font-mono" dir="ltr" placeholder="Telegram ID" value={form.telegram_id} onChange={(e) => setForm({ ...form, telegram_id: e.target.value })} required />
                <input className="field" placeholder="الاسم الكامل" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                <input className="field" dir="ltr" placeholder="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
                <button type="submit" disabled={saving} className="brand-gradient flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} إضافة
                </button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="relative mb-4 max-w-md">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input className="field pr-10" placeholder="ابحث بالاسم أو المعرف…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="لا يوجد مشتركون" description="أضف مشتركاً يدوياً أو استخدم البوت لتسجيل المستخدمين." />
      ) : (
        <div className="panel overflow-hidden">
          {filtered.map((item) => (
            <div key={item.id} className="flex flex-col gap-2 border-b border-white/5 px-4 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">{item.full_name || "بدون اسم"}</p>
                  <StatusPill status={item.status} />
                </div>
                <p className="text-[11px] text-muted-foreground" dir="ltr">
                  {item.telegram_id}{item.username ? ` · @${item.username}` : ""} · {formatDateTime(item.created_date)}
                </p>
                {item.notes ? <p className="mt-0.5 text-[11px] text-amber-300/80">{item.notes}</p> : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => editNotes(item)} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-foreground"><Pencil className="h-3.5 w-3.5" /></button>
                {item.status === "banned" ? (
                  <button onClick={() => setStatus(item, "active")} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 px-2.5 py-1.5 text-[11px] text-emerald-300"><ShieldOff className="h-3.5 w-3.5" /> فك الحظر</button>
                ) : (
                  <>
                    <button onClick={() => setStatus(item, "muted")} className="rounded-lg border border-amber-500/30 px-2.5 py-1.5 text-[11px] text-amber-300">كتم</button>
                    <button onClick={() => setStatus(item, "banned")} className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] text-rose-300"><Ban className="h-3.5 w-3.5" /> حظر</button>
                  </>
                )}
                <button onClick={() => remove(item)} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-muted-foreground"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}