import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Radio, Plus, Trash2, ShieldCheck, Loader2, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, EmptyState } from "@/components/ui-shared/PageBits";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createDestination, checkDestination, sendTestMessage } from "@/lib/server-fns";
import { formatDateTime, formatNumber } from "@/lib/format";

export const Route = createFileRoute("/_authed/destinations")({
  component: DestinationsPage,
});

const TYPE_LABEL = { channel: "قناة", group: "مجموعة", supergroup: "مجموعة فائقة" };

function DestinationsPage() {
  const [items, setItems] = useState([]);
  const [bots, setBots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ botId: "", chatId: "", type: "channel", folder: "" });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [testId, setTestId] = useState(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const addDestination = useServerFn(createDestination);
  const verify = useServerFn(checkDestination);
  const testPublish = useServerFn(sendTestMessage);

  async function load() {
    setLoading(true);
    try {
      const [destinations, botList] = await Promise.all([
        base44.entities.Destination.list({ sort: "-created_date", limit: 200 }),
        base44.entities.TelegramBot.list({ limit: 50 }),
      ]);
      const d = Array.isArray(destinations) ? destinations : destinations.items || [];
      const b = Array.isArray(botList) ? botList : botList.items || [];
      setItems(d);
      setBots(b);
      if (!form.botId && b[0]) setForm((prev) => ({ ...prev, botId: b[0].id }));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesQuery =
        !query ||
        (item.title || "").toLowerCase().includes(query.toLowerCase()) ||
        (item.username || "").toLowerCase().includes(query.toLowerCase()) ||
        (item.chat_id || "").includes(query);
      const matchesType = typeFilter === "all" || item.type === typeFilter;
      return matchesQuery && matchesType;
    });
  }, [items, query, typeFilter]);

  async function handleAdd(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await addDestination({ data: form });
      if (result.canPost) toast.success("تم ربط الوجهة والبوت مشرف بها");
      else toast.warning("تم الربط، لكن البوت لا يملك صلاحية النشر — أضفه كمشرف");
      setOpen(false);
      setForm({ botId: form.botId, chatId: "", type: "channel", folder: "" });
      await load();
    } catch (error) {
      toast.error(error.message || "تعذر ربط الوجهة — تأكد من المعرّف وأن البوت عضو بها");
    } finally {
      setSaving(false);
    }
  }

  async function handleVerify(item) {
    setBusyId(item.id);
    try {
      const result = await verify({ data: { destinationId: item.id } });
      if (result.ok && result.canPost) toast.success("البوت مشرف ويمكنه النشر");
      else toast.error(result.error || "البوت لا يملك صلاحية النشر");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleTestPublish(item) {
    setTestId(item.id);
    try {
      const result = await testPublish({ data: { destinationId: item.id } });
      if (result.ok) {
        toast.success("تم إرسال رسالة تجريبية فعلية إلى القناة");
        await load();
      } else {
        toast.error(result.error || "تعذر الإرسال — تأكد أن البوت مشرف بصلاحية النشر");
      }
    } finally {
      setTestId(null);
    }
  }

  async function remove(item) {
    if (!confirm(`حذف ${item.title}؟`)) return;
    await base44.entities.Destination.delete(item.id);
    toast.success("تم حذف الوجهة");
    await load();
  }

  return (
    <div>
      <PageHeader
        title="القنوات والمجموعات"
        subtitle="اربط الوجهات بالبوتات وتأكد من صلاحيات النشر"
        icon={Radio}
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25">
                <Plus className="h-4 w-4" /> إضافة وجهة
              </button>
            </DialogTrigger>
            <DialogContent className="border-white/10 bg-[hsl(222_44%_7%)] sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-right font-heading">ربط قناة أو مجموعة</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAdd} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">البوت المسؤول</label>
                  <select className="field" value={form.botId} onChange={(e) => setForm({ ...form, botId: e.target.value })} required>
                    <option value="">اختر بوتاً</option>
                    {bots.map((bot) => (
                      <option key={bot.id} value={bot.id}>{bot.name} (@{bot.username || bot.bot_id})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">معرّف القناة</label>
                  <input className="field font-mono" dir="ltr" value={form.chatId} onChange={(e) => setForm({ ...form, chatId: e.target.value })} placeholder="@my_channel أو -1001234567890" required />
                  <p className="mt-1.5 text-[11px] text-muted-foreground">للقنوات الخاصة استخدم المعرّف الرقمي. يجب أن يكون البوت مشرفاً بصلاحية النشر.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">النوع</label>
                    <select className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                      <option value="channel">قناة</option>
                      <option value="group">مجموعة</option>
                      <option value="supergroup">مجموعة فائقة</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">المجلد</label>
                    <input className="field" value={form.folder} onChange={(e) => setForm({ ...form, folder: e.target.value })} placeholder="مثال: تقنية" />
                  </div>
                </div>
                <button type="submit" disabled={saving || !form.botId} className="brand-gradient flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {saving ? "جارٍ التحقق…" : "تحقق وربط"}
                </button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input className="field pr-10" placeholder="ابحث بالاسم أو المعرف…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field sm:w-48" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">كل الأنواع</option>
          <option value="channel">قنوات</option>
          <option value="group">مجموعات</option>
          <option value="supergroup">مجموعات فائقة</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Radio} title="لا توجد وجهات" description="أضف قناة أو مجموعة واربطها ببوت لتبدأ النشر." />
      ) : (
        <div className="panel overflow-hidden">
          <div className="hidden grid-cols-12 gap-3 border-b border-white/10 px-4 py-3 text-[11px] font-semibold text-muted-foreground md:grid">
            <span className="col-span-4">الوجهة</span>
            <span className="col-span-2">النوع</span>
            <span className="col-span-2">الأعضاء</span>
            <span className="col-span-2">صلاحية النشر</span>
            <span className="col-span-2 text-left">إجراءات</span>
          </div>
          {filtered.map((item) => (
            <div key={item.id} className="grid grid-cols-1 gap-3 border-b border-white/5 px-4 py-3 text-sm last:border-0 md:grid-cols-12 md:items-center">
              <div className="md:col-span-4">
                <p className="font-semibold text-foreground">{item.title}</p>
                <p className="text-[11px] text-muted-foreground" dir="ltr">{item.username ? `@${item.username}` : item.chat_id}</p>
                {item.error_message ? <p className="mt-0.5 text-[11px] text-rose-300">{item.error_message}</p> : null}
              </div>
              <div className="md:col-span-2 text-xs text-muted-foreground">{TYPE_LABEL[item.type] || item.type}{item.folder ? ` · ${item.folder}` : ""}</div>
              <div className="md:col-span-2 text-xs text-muted-foreground">{item.members_count ? formatNumber(item.members_count) : "—"}</div>
              <div className="md:col-span-2">
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${item.can_post ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300" : "border-rose-500/30 bg-rose-500/15 text-rose-300"}`}>
                  <ShieldCheck className="h-3 w-3" /> {item.can_post ? "متاحة" : "غير متاحة"}
                </span>
                <p className="mt-1 text-[10px] text-muted-foreground">{formatDateTime(item.last_checked)}</p>
              </div>
              <div className="flex flex-wrap gap-2 md:col-span-2 md:justify-end">
                <button onClick={() => handleVerify(item)} disabled={busyId === item.id} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
                  {busyId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "فحص"}
                </button>
                <button onClick={() => handleTestPublish(item)} disabled={testId === item.id} className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/20 disabled:opacity-60">
                  {testId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} اختبار نشر
                </button>
                <button onClick={() => remove(item)} className="rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/10">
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