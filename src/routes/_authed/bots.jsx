import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Plus, RefreshCw, Trash2, Power, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, EmptyState, StatusPill } from "@/components/ui-shared/PageBits";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createBot, testBot } from "@/lib/server-fns";
import { formatDateTime, maskToken } from "@/lib/format";

export const Route = createFileRoute("/_authed/bots")({
  component: BotsPage,
});

function BotsPage() {
  const [bots, setBots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const addBot = useServerFn(createBot);
  const checkBot = useServerFn(testBot);

  async function load() {
    setLoading(true);
    try {
      const items = await base44.entities.TelegramBot.list({ sort: "-created_date", limit: 100 });
      setBots(Array.isArray(items) ? items : items.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await addBot({ data: { token, name } });
      toast.success("تم ربط البوت بنجاح");
      setOpen(false);
      setToken("");
      setName("");
      await load();
    } catch (error) {
      toast.error(error.message || "تعذر التحقق من التوكن");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest(bot) {
    setBusyId(bot.id);
    try {
      const result = await checkBot({ data: { botId: bot.id } });
      if (result.ok) toast.success(`الاتصال سليم — @${result.username}`);
      else toast.error(result.error || "فشل الاتصال");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleBot(bot) {
    await base44.entities.TelegramBot.update(bot.id, { status: bot.status === "active" ? "inactive" : "active" });
    await load();
  }

  async function removeBot(bot) {
    if (!confirm(`حذف البوت ${bot.name}؟`)) return;
    await base44.entities.TelegramBot.delete(bot.id);
    toast.success("تم حذف البوت");
    await load();
  }

  return (
    <div>
      <PageHeader
        title="إدارة البوتات"
        subtitle="اربط عدة بوتات تيليجرام وتحقق من صلاحياتها"
        icon={Bot}
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25">
                <Plus className="h-4 w-4" /> إضافة بوت
              </button>
            </DialogTrigger>
            <DialogContent className="border-white/10 bg-[hsl(222_44%_7%)] sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-right font-heading">ربط بوت جديد</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAdd} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">توكن البوت (Bot Token)</label>
                  <input className="field font-mono" dir="ltr" value={token} onChange={(e) => setToken(e.target.value)} placeholder="123456789:AA..." required />
                  <p className="mt-1.5 text-[11px] text-muted-foreground">احصل عليه من @BotFather في تيليجرام. يُخزَّن ولا يُعرض كاملاً بعد الحفظ.</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">اسم للعرض (اختياري)</label>
                  <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="بوت القناة الرئيسية" />
                </div>
                <button type="submit" disabled={saving} className="brand-gradient flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {saving ? "جارٍ التحقق…" : "تحقق وربط"}
                </button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
      ) : bots.length === 0 ? (
        <EmptyState icon={Bot} title="لا توجد بوتات بعد" description="أضف أول بوت باستخدام التوكن من BotFather للبدء في ربط القنوات والنشر." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {bots.map((bot) => (
            <div key={bot.id} className="glass-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="brand-gradient flex h-11 w-11 items-center justify-center rounded-xl text-white">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold text-foreground">{bot.name}</p>
                    <p className="text-[11px] text-muted-foreground" dir="ltr">@{bot.username || bot.bot_id}</p>
                  </div>
                </div>
                <StatusPill status={bot.status} />
              </div>
              <div className="mt-4 space-y-1.5 rounded-xl border border-white/10 bg-black/20 p-3 text-[11px] text-muted-foreground">
                <p className="flex justify-between gap-2"><span>التوكن</span><span dir="ltr" className="font-mono text-foreground/80">{maskToken(bot.token)}</span></p>
                <p className="flex justify-between gap-2"><span>آخر فحص</span><span>{formatDateTime(bot.last_checked)}</span></p>
                {bot.error_message ? <p className="text-rose-300">{bot.error_message}</p> : null}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => handleTest(bot)} disabled={busyId === bot.id} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
                  {busyId === bot.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} اختبار
                </button>
                <button onClick={() => toggleBot(bot)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
                  <Power className="h-3.5 w-3.5" /> {bot.status === "active" ? "إيقاف" : "تشغيل"}
                </button>
                <button onClick={() => removeBot(bot)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/10">
                  <Trash2 className="h-3.5 w-3.5" /> حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}