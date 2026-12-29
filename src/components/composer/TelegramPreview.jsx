import { Image } from "@/components/ui/image";
import { safeHtml } from "@/lib/format";

export default function TelegramPreview({ title, content, media, mediaType, rows, poll }) {
  const buttons = (rows || []).filter((row) => row.some((button) => button.text));
  return (
    <div className="rounded-2xl border border-white/10 bg-[hsl(210_30%_12%)] p-4">
      <div className="mb-3 flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-emerald-400" /> معاينة مباشرة
      </div>
      <div className="rounded-xl bg-[hsl(210_28%_15%)] p-3">
        {media?.length > 0 && (mediaType === "photo" || mediaType === "album") && (
          <div className="mb-2 grid grid-cols-2 gap-1 overflow-hidden rounded-lg">
            {media.slice(0, 4).map((url) => (
              <Image key={url} src={url} alt="معاينة" className="h-24 w-full object-cover" fittingType="fill" />
            ))}
          </div>
        )}
        {media?.length > 0 && mediaType !== "photo" && mediaType !== "album" && (
          <div className="mb-2 rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] text-muted-foreground" dir="ltr">
            {mediaType.toUpperCase()} · {media.length} file(s)
          </div>
        )}
        {title ? <p className="mb-1 text-sm font-bold text-white">{title}</p> : null}
        {content ? (
          <p
            className="whitespace-pre-wrap break-words text-[13px] leading-6 text-white/90 [&_a]:text-sky-300 [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: safeHtml(content) }}
          />
        ) : (
          <p className="text-[12px] text-white/40">اكتب نص المنشور ليظهر هنا…</p>
        )}
        {poll?.question ? (
          <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
            <p className="text-xs font-bold text-white">{poll.question}</p>
            <div className="mt-2 space-y-1.5">
              {poll.options.filter(Boolean).map((option, index) => (
                <div key={index} className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-white/80">
                  {option} <span className="text-white/40">· 0%</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {buttons.length > 0 && (
          <div className="mt-3 space-y-1">
            {buttons.map((row, rowIndex) => (
              <div key={rowIndex} className="flex gap-1">
                {row.filter((button) => button.text).map((button, index) => (
                  <span key={index} className="flex-1 rounded-md bg-[hsl(210_20%_24%)] px-2 py-1.5 text-center text-[11px] font-semibold text-sky-200">
                    {button.text}
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}