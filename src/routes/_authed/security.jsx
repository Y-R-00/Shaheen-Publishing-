import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, Plus, Trash2, Loader2, CheckCircle2, XCircle, Save } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { PageHeader, EmptyState } from "@/components/ui-shared/PageBits";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { checkSubscription } from "@/lib/server-fns";
import { loadSettings, saveSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/security")({
  component: SecurityPage,
});

function SecurityPage() {
  const [subs, setSubs] = useState([]);
  const [bots, setBots] = useState([]);
  const [logs, setLogs] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", chat_id: "", username: "", bot_id: "" });
  const [saving, setSaving] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [testId, setTestId] = useState("");
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(null);

  const verify = useServerFn(checkSubscription);

  async function load() {
    setLoading(true);
    try {
      const [subsResult, botsResult, logsResult, settingsRecord] = await Promise.all([
        base44.entities.ForcedSubscription.list({ sort: "-created_date", limit: 100 }),
        base44.entities.TelegramBot.list({ limit: 50 }),
        base44.entities.AuditLog.list({ sort: "-created_date", limit: 20 }),
        loadSettings(),
      ]);
      setSubs(Array.isArray(subsResult) ? subsResult : subsResult.items || []);
      setBots(Array.isArray(botsResult) ? botsResult : botsResult.items || []);
      setLogs(Array.isArray(logsResult) ? logsResult : logsResult.items || []);
      setSettings(settingsRecord);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addSub(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await base44.entities.ForcedSubscription.create({ ...form, enabled: true });
      toast.success("تمت إضافة قناة الاشتراك الإجباري");
      setOpen(false);
      setForm({ title: "", chat_id: "", username: "", bot_id: "" });
      await load();
    } catch (error) {
      toast.error(error.message || "تعذر الإضافة");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(sub) {
    await base44.entities.ForcedSubscription.update(sub.id, { enabled: !sub.enabled });
    await load();
  }

  async function remove(sub) {
    if (!confirm("حذف قناة الاشتراك الإجباري؟")) return;
    await base44.entities.ForcedSubscription.delete(sub.id);
    await load();
  }

  async function runCheck(sub) {
    if (!testId.trim()) return toast.error("أدخل Telegram ID للتحقق");
    setTesting(sub.id);
    setTestResult(null);
    try {
      const result = await verify({ data: { subscriptionId: sub.id, telegramUserId: testId.trim() } });
      setTestResult(result);
      if (result.ok) toast.success(result.subscribed ? "المستخدم مشترك" : "المستخدم غير مشترك");
      else toast.error(result.error || "تعذر التحقق");
    } finally {
      setTesting(null);
    }
  }

  async function persistSettings() {
    setSavingSettings(true);
    try {
      await saveSettings(settings?.id, {
        anti_spam_enabled: settings.anti_spam_enabled,
        flood_limit: Number(settings.flood_limit) || 0,
        block_links: settings.block_links,
        banned_words: settings.banned_words,
        warnings_limit: Number(settings.warnings_limit) || 0,
      });
      toast.success("تم حفظ إعدادات الحماية");
    } catch (error) {
      toast.error(error.message || "تعذر الحفظ");
    } finally {
      setSavingSettings(false);
    }
  }

  if (loading || !settings) {
    return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>;
  }

  return (
    <div>
      <PageHeader
        title="الحماية والاشتراك الإجباري"
        subtitle="تحقق من العضوية عبر getChatMember، واضبط مكافحة السبام وسجل التدقيق"
        icon={ShieldCheck}
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25">
                <Plus className="h-4 w-4" /> إضافة قناة إجبارية
              </button>
            </DialogTrigger>
            <DialogContent className="border-white/10 bg-[hsl(222_44%_7%)] sm:max-w-md">
              <DialogHeader><DialogTitle className="text-right font-heading">قناة اشتراك إجباري</DialogTitle></DialogHeader>
              <form onSubmit={addSub} className="space-y-3">
                <input className="field" placeholder="اسم القناة" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                <input className="field font-mono" dir="ltr" placeholder="@channel أو -100…" value={form.chat_id} onChange={(e) => setForm({ ...form, chat_id: e.target.value })} required />
                <input className="field" dir="ltr" placeholder="username (اختياري)" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
                <select className="field" value={form.bot_id} onChange={(e) => setForm({ ...form, bot_id: e.target.value })}>
                  <option value="">البوت الذي سيتحقق (مطلوب للتحقق)</option>
                  {bots.map((bot) => <option key={bot.id} value={bot.id}>{bot.name}</option>)}
                </select>
                <p className="text-[11px] text-muted-foreground">يجب أن يكون البوت مشرفاً في القناة حتى يعمل التحقق عبر getChatMember.</p>
                <button type="submit" disabled={saving} className="brand-gradient flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} إضافة
                </button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="glass-card p-5">
          <h2 className="mb-3 font-heading text-sm font-bold text-foreground">قنوات الاشتراك الإجباري</h2>
          <input className="field mb-3" dir="ltr" placeholder="Telegram ID للتحقق التجريبي" value={testId} onChange={(e) => setTestId(e.target.value)} />
          {subs.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="لا توجد قنوات" description="أضف قناة ليُطلب من المستخدم الاشتراك بها قبل استخدام الخدمة." />
          ) : (
            <div className="space-y-2">
              {subs.map((sub) => (
                <div key={sub.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">{sub.title}</p>
                    <button onClick={() => toggle(sub)} className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${sub.enabled ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-white/10 text-muted-foreground"}`}>
                      {sub.enabled ? "مُفعّلة" : "متوقفة"}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground" dir="ltr">{sub.username ? `@${sub.username}` : sub.chat_id}</p>
                  <div className="mt-2 flex gap-1.5">
                    <button onClick={() => runCheck(sub)} disabled={testing === sub.id} className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-[11px] font-semibold text-primary">
                      {testing === sub.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} تحقق
                    </button>
                    <button onClick={() => remove(sub)} className="rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  {testResult && testing === null ? (
                    <p className={`mt-2 flex items-center gap-1 text-[11px] ${testResult.subscribed ? "text-emerald-300" : "text-rose-300"}`}>
                      {testResult.subscribed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {testResult.ok ? (testResult.subscribed ? `مشترك (${testResult.status})` : `غير مشترك (${testResult.status})`) : testResult.error}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="glass-card p-5">
          <h2 className="mb-3 font-heading text-sm font-bold text-foreground">إعدادات مكافحة السبام</h2>
          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs">
              <span>تفعيل مكافحة السبام</span>
              <input type="checkbox" checked={!!settings.anti_spam_enabled} onChange={(e) => setSettings({ ...settings, anti_spam_enabled: e.target.checked })} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs">
              <span>منع الروابط</span>
              <input type="checkbox" checked={!!settings.block_links} onChange={(e) => setSettings({ ...settings, block_links: e.target.checked })} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
            </label>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">حد الرسائل خلال الدقيقة (Flood)</label>
              <input type="number" className="field" value={settings.flood_limit} onChange={(e) => setSettings({ ...settings, flood_limit: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">عدد التحذيرات قبل الحظر</label>
              <input type="number" className="field" value={settings.warnings_limit} onChange={(e) => setSettings({ ...settings, warnings_limit: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">كلمات محظورة (مفصولة بفواصل)</label>
              <textarea className="field min-h-[70px]" value={settings.banned_words || ""} onChange={(e) => setSettings({ ...settings, banned_words: e.target.value })} />
            </div>
            <button onClick={persistSettings} disabled={savingSettings} className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">
              {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} حفظ
            </button>
          </div>
        </section>
      </div>

      <section className="panel mt-5 overflow-hidden">
        <div className="border-b border-white/10 px-4 py-3">
          <h2 className="font-heading text-sm font-bold text-foreground">سجل التدقيق</h2>
        </div>
        {logs.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-muted-foreground">لا توجد أحداث مسجلة.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {logs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <span className="font-semibold text-foreground/90">{log.action}</span>
                <span className="text-muted-foreground">{log.target}</span>
                <span className={`text-[10px] ${log.severity === "critical" ? "text-rose-300" : log.severity === "warning" ? "text-amber-300" : "text-muted-foreground"}`}>{log.details}</span>
                <span className="text-[10px] text-muted-foreground">{formatDateTime(log.created_date)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}