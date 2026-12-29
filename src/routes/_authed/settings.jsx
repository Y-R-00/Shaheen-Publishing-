import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Settings as SettingsIcon, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui-shared/PageBits";
import { loadSettings, saveSettings } from "@/lib/settings";

export const Route = createFileRoute("/_authed/settings")({
  component: SettingsPage,
});

const TIMEZONES = ["Asia/Amman", "Asia/Riyadh", "Asia/Dubai", "Africa/Cairo", "Europe/Istanbul", "UTC"];

function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  async function save() {
    setSaving(true);
    try {
      const { id, created_date, updated_date, created_by_id, ...values } = settings;
      await saveSettings(id, values);
      toast.success("تم حفظ الإعدادات");
    } catch (error) {
      toast.error(error.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>;
  }

  function update(patch) {
    setSettings({ ...settings, ...patch });
  }

  return (
    <div>
      <PageHeader
        title="إعدادات المنصة"
        subtitle="اللغة والتوقيت والنشر والذكاء الاصطناعي والإشعارات"
        icon={SettingsIcon}
        actions={
          <button onClick={save} disabled={saving} className="brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} حفظ التغييرات
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="glass-card p-5">
          <h2 className="mb-4 font-heading text-sm font-bold text-foreground">الإعدادات العامة</h2>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">لغة الواجهة</label>
              <select className="field" value={settings.language} onChange={(e) => update({ language: e.target.value })}>
                <option value="ar">العربية (RTL)</option>
                <option value="en">English</option>
              </select>
              <p className="mt-1 text-[10px] text-muted-foreground">الواجهة الحالية عربية بالكامل باتجاه RTL؛ حفظ الإنجليزية لا يغيّر لغة الواجهة بعد.</p>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">المنطقة الزمنية</label>
              <select className="field" value={settings.timezone} onChange={(e) => update({ timezone: e.target.value })}>
                {TIMEZONES.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">صيغة النشر الافتراضية</label>
              <select className="field" value={settings.default_parse_mode} onChange={(e) => update({ default_parse_mode: e.target.value })}>
                <option value="HTML">HTML</option>
                <option value="MarkdownV2">MarkdownV2</option>
                <option value="none">نص عادي</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">توقيع يُضاف أسفل المنشورات</label>
              <textarea className="field min-h-[70px]" value={settings.signature || ""} onChange={(e) => update({ signature: e.target.value })} placeholder="SHAHEEN PUBLISHER" />
            </div>
          </div>
        </section>

        <section className="glass-card p-5">
          <h2 className="mb-4 font-heading text-sm font-bold text-foreground">النشر والإشعارات</h2>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">عدد محاولات إعادة النشر عند الفشل</label>
              <input type="number" className="field" value={settings.retry_limit} onChange={(e) => update({ retry_limit: e.target.value })} />
            </div>
            <label className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs">
              <span>إشعار عند فشل النشر</span>
              <input type="checkbox" checked={!!settings.notify_on_fail} onChange={(e) => update({ notify_on_fail: e.target.checked })} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs">
              <span>إشعار عند نجاح النشر</span>
              <input type="checkbox" checked={!!settings.notify_on_success} onChange={(e) => update({ notify_on_success: e.target.checked })} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
            </label>
          </div>
        </section>

        <section className="glass-card p-5">
          <h2 className="mb-4 font-heading text-sm font-bold text-foreground">المساعد الذكي (اختياري)</h2>
          <label className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs">
            <span>تفعيل المساعد الذكي في المحرر</span>
            <input type="checkbox" checked={!!settings.ai_enabled} onChange={(e) => update({ ai_enabled: e.target.checked })} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
          </label>
          <p className="mt-2 text-[11px] text-muted-foreground">
            يعمل عبر مزوّد الذكاء الاصطناعي المدمج في المنصة ولا يحتاج مفاتيح خارجية. لا يُنشر أي منشور تلقائياً دون ضغطك على زر النشر.
          </p>
        </section>

        <section className="glass-card p-5">
          <h2 className="mb-4 font-heading text-sm font-bold text-foreground">حالة المكونات</h2>
          <ul className="space-y-2 text-xs">
            {[
              { label: "Telegram Bot API", value: "جاهز — يتطلب توكن بوت" },
              { label: "قاعدة البيانات", value: "متصلة (سحابية مُدارة)" },
              { label: "الجدولة", value: "مهام محفوظة في قاعدة البيانات" },
              { label: "التخزين", value: "تخزين ملفات المنصة" },
            ].map((row) => (
              <li key={row.label} className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2">
                <span className="text-foreground/90">{row.label}</span>
                <span className="text-[11px] text-emerald-300">{row.value}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}