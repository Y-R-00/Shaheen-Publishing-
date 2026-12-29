import { useState } from "react";
import { Upload, Loader2, X, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";

export default function MediaUploader({ media, mediaType, onChange }) {
  const [uploading, setUploading] = useState(false);

  async function handleFiles(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const urls = [];
      for (const file of files) {
        if (file.size > 20 * 1024 * 1024) {
          toast.error(`${file.name}: الحجم أكبر من 20MB`);
          continue;
        }
        const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
        urls.push(file_url);
      }
      if (urls.length) {
        const next = [...media, ...urls];
        const guessed = guessType(files[0].type);
        onChange(next, next.length > 1 && guessed === "photo" ? "album" : guessed);
        toast.success(`تم رفع ${urls.length} ملف`);
      }
    } catch (error) {
      toast.error(error.message || "تعذر رفع الملف");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function guessType(mime = "") {
    if (mime.startsWith("image/")) return "photo";
    if (mime.startsWith("video/")) return "video";
    if (mime.startsWith("audio/")) return "audio";
    return "document";
  }

  function move(index, direction) {
    const next = [...media];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next, mediaType);
  }

  function remove(index) {
    const next = media.filter((_, i) => i !== index);
    onChange(next, next.length === 0 ? "none" : mediaType);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/20 px-4 py-2.5 text-xs font-semibold text-foreground hover:border-primary/60 hover:bg-white/5">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? "جارٍ الرفع…" : "رفع صور / فيديو / مستندات"}
          <input type="file" multiple className="hidden" onChange={handleFiles} accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.zip" />
        </label>
        <select className="field w-auto py-2 text-xs" value={mediaType} onChange={(e) => onChange(media, e.target.value)}>
          <option value="none">بدون وسائط</option>
          <option value="photo">صورة</option>
          <option value="video">فيديو</option>
          <option value="document">مستند</option>
          <option value="audio">ملف صوتي</option>
          <option value="album">ألبوم صور</option>
        </select>
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">تُخزَّن الملفات على رابط عام (stored publicly — anyone with the link can open them) ليتمكن تيليجرام من جلبها.</p>

      {media.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {media.map((url, index) => (
            <div key={`${url}-${index}`} className="group relative overflow-hidden rounded-xl border border-white/10 bg-black/30">
              {mediaType === "photo" || mediaType === "album" ? (
                <Image src={url} alt={`وسيط ${index + 1}`} className="h-24 w-full object-cover" fittingType="fill" />
              ) : (
                <div className="flex h-24 items-center justify-center px-2 text-center text-[10px] text-muted-foreground" dir="ltr">
                  {url.split("/").pop()?.slice(0, 22)}
                </div>
              )}
              <div className="absolute inset-x-1 top-1 flex justify-between opacity-0 transition group-hover:opacity-100">
                <div className="flex gap-1">
                  <button type="button" onClick={() => move(index, -1)} className="rounded-md bg-black/70 p-1 text-white"><ArrowUp className="h-3 w-3" /></button>
                  <button type="button" onClick={() => move(index, 1)} className="rounded-md bg-black/70 p-1 text-white"><ArrowDown className="h-3 w-3" /></button>
                </div>
                <button type="button" onClick={() => remove(index)} className="rounded-md bg-rose-600/80 p-1 text-white"><X className="h-3 w-3" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}