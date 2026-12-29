import { Plus, Trash2, Link2 } from "lucide-react";

export default function ButtonsBuilder({ rows, onChange }) {
  function updateButton(rowIndex, buttonIndex, patch) {
    const next = rows.map((row, r) => (r === rowIndex ? row.map((b, i) => (i === buttonIndex ? { ...b, ...patch } : b)) : row));
    onChange(next);
  }

  function addRow() {
    onChange([...rows, [{ text: "", url: "" }]]);
  }

  function addButton(rowIndex) {
    if (rows[rowIndex].length >= 3) return;
    const next = rows.map((row, r) => (r === rowIndex ? [...row, { text: "", url: "" }] : row));
    onChange(next);
  }

  function removeButton(rowIndex, buttonIndex) {
    const next = rows
      .map((row, r) => (r === rowIndex ? row.filter((_, i) => i !== buttonIndex) : row))
      .filter((row) => row.length > 0);
    onChange(next);
  }

  function moveRow(rowIndex, direction) {
    const target = rowIndex + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[rowIndex], next[target]] = [next[target], next[rowIndex]];
    onChange(next);
  }

  return (
    <div className="space-y-3">
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} className="rounded-xl border border-white/10 bg-black/20 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground">الصف {rowIndex + 1}</span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => moveRow(rowIndex, -1)} className="rounded-md border border-white/10 px-1.5 text-[10px] text-muted-foreground">▲</button>
              <button type="button" onClick={() => moveRow(rowIndex, 1)} className="rounded-md border border-white/10 px-1.5 text-[10px] text-muted-foreground">▼</button>
              <button type="button" onClick={addRow} className="rounded-md border border-white/10 px-1.5 text-[10px] text-muted-foreground">+ صف</button>
            </div>
          </div>
          <div className="space-y-2">
            {row.map((button, buttonIndex) => (
              <div key={buttonIndex} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  className="field py-2 text-xs"
                  placeholder="نص الزر"
                  value={button.text}
                  onChange={(e) => updateButton(rowIndex, buttonIndex, { text: e.target.value })}
                />
                <div className="relative flex-1">
                  <Link2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    className="field py-2 pr-8 text-xs"
                    dir="ltr"
                    placeholder="https://example.com"
                    value={button.url}
                    onChange={(e) => updateButton(rowIndex, buttonIndex, { url: e.target.value })}
                  />
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => addButton(rowIndex)} className="rounded-md border border-white/10 p-1.5 text-muted-foreground hover:text-foreground"><Plus className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => removeButton(rowIndex, buttonIndex)} className="rounded-md border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/10"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <button type="button" onClick={addRow} className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-white/20 px-3 py-2 text-[11px] font-semibold text-muted-foreground hover:border-primary/50 hover:text-foreground">
        <Plus className="h-3.5 w-3.5" /> إضافة صف أزرار
      </button>
      <p className="text-[11px] text-muted-foreground">الأزرار تظهر أسفل المنشور كـ Inline Keyboard — كل صف حتى 3 أزرار كما يسمح تيليجرام.</p>
    </div>
  );
}