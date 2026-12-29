import { Plus, Trash2 } from "lucide-react";

export default function PollBuilder({ poll, onChange }) {
  function update(patch) {
    onChange({ ...poll, ...patch });
  }

  function updateOption(index, value) {
    update({ options: poll.options.map((option, i) => (i === index ? value : option)) });
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">سؤال الاستطلاع</label>
        <input className="field" value={poll.question} onChange={(e) => update({ question: e.target.value })} placeholder="ما رأيك في المحتوى الجديد؟" maxLength={300} />
      </div>
      <div className="space-y-2">
        {poll.options.map((option, index) => (
          <div key={index} className="flex items-center gap-2">
            <span className="w-5 text-center text-[11px] text-muted-foreground">{index + 1}</span>
            <input className="field py-2 text-sm" value={option} onChange={(e) => updateOption(index, e.target.value)} placeholder={`الخيار ${index + 1}`} maxLength={100} />
            <button
              type="button"
              onClick={() => update({ options: poll.options.filter((_, i) => i !== index) })}
              disabled={poll.options.length <= 2}
              className="rounded-md border border-rose-500/30 p-1.5 text-rose-300 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => update({ options: [...poll.options, ""] })}
          disabled={poll.options.length >= 10}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-white/20 px-3 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> إضافة خيار
        </button>
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-foreground/90">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={poll.anonymous} onChange={(e) => update({ anonymous: e.target.checked })} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
          استطلاع مجهول
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={poll.multiple} onChange={(e) => update({ multiple: e.target.checked })} className="h-4 w-4 accent-[hsl(217_91%_60%)]" />
          السماح بإجابات متعددة
        </label>
      </div>
      <p className="text-[11px] text-muted-foreground">
        يُرسل عبر sendPoll الحقيقي في Telegram. لا يدعم Bot API إرفاق أزرار داخل رسالة الاستطلاع نفسها، لذا تُرسل أزرارك في رسالة مرتبطة أسفله.
      </p>
    </div>
  );
}