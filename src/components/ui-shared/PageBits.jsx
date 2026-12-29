import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="mt-0.5 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
            <Icon className="h-5 w-5 text-primary" strokeWidth={1.8} />
          </div>
        )}
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = "primary" }) {
  const tones = {
    primary: "from-primary/25 to-primary/0 text-primary",
    accent: "from-accent/25 to-accent/0 text-accent",
    cyan: "from-cyan-500/25 to-cyan-500/0 text-cyan-400",
    emerald: "from-emerald-500/25 to-emerald-500/0 text-emerald-400",
    amber: "from-amber-500/25 to-amber-500/0 text-amber-400",
    rose: "from-rose-500/25 to-rose-500/0 text-rose-400",
  };
  return (
    <div className="glass-card relative overflow-hidden p-5">
      <div className={cn("pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br blur-2xl", tones[tone])} />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-foreground">{value}</p>
          {hint && <p className="mt-1 text-[11px] text-muted-foreground/80">{hint}</p>}
        </div>
        {Icon && (
          <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br", tones[tone])}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="panel flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      {Icon && (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
          <Icon className="h-6 w-6 text-muted-foreground" strokeWidth={1.7} />
        </div>
      )}
      <p className="font-heading text-base font-bold text-foreground">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}

export function StatusPill({ status }) {
  const map = {
    published: { label: "تم النشر", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
    scheduled: { label: "مجدول", cls: "bg-primary/15 text-primary border-primary/30" },
    draft: { label: "مسودة", cls: "bg-white/10 text-muted-foreground border-white/15" },
    publishing: { label: "جارٍ النشر", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
    failed: { label: "فاشل", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
    cancelled: { label: "ملغى", cls: "bg-white/5 text-muted-foreground border-white/10" },
    active: { label: "نشط", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
    inactive: { label: "متوقف", cls: "bg-white/10 text-muted-foreground border-white/15" },
    error: { label: "خطأ", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
  };
  const item = map[status] || { label: status || "—", cls: "bg-white/10 text-muted-foreground border-white/15" };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", item.cls)}>
      {item.label}
    </span>
  );
}