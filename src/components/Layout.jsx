import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  LayoutDashboard,
  FileText,
  PenSquare,
  CalendarDays,
  Bot,
  Radio,
  Vote,
  Layers,
  TrendingUp,
  Users,
  ShieldCheck,
  Settings,
  UserRound,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { to: "/", label: "لوحة التحكم", icon: LayoutDashboard, exact: true },
  { to: "/posts", label: "المنشورات", icon: FileText },
  { to: "/composer", label: "محرر المنشورات", icon: PenSquare },
  { to: "/calendar", label: "التقويم والجدولة", icon: CalendarDays },
  { to: "/bots", label: "البوتات", icon: Bot },
  { to: "/destinations", label: "القنوات والمجموعات", icon: Radio },
  { to: "/polls", label: "استطلاعات الرأي", icon: Vote },
  { to: "/templates", label: "القوالب", icon: Layers },
  { to: "/analytics", label: "التحليلات", icon: TrendingUp },
  { to: "/subscribers", label: "المشتركون", icon: Users },
  { to: "/security", label: "الحماية والاشتراك الإجباري", icon: ShieldCheck },
  { to: "/settings", label: "الإعدادات", icon: Settings },
];

function NavList({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          activeOptions={{ exact: !!item.exact }}
          className="nav-item"
          activeProps={{ className: cn("nav-item", "nav-item-active") }}
        >
          <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          <span className="truncate">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3 px-2">
      <div className="brand-gradient flex h-10 w-10 items-center justify-center rounded-xl shadow-lg shadow-primary/25">
        <span className="text-lg font-black text-white">S</span>
      </div>
      <div className="leading-tight">
        <p className="font-heading text-sm font-extrabold tracking-wide text-foreground">SHAHEEN</p>
        <p className="text-[10px] font-medium tracking-[0.22em] text-muted-foreground">PUBLISHER</p>
      </div>
    </Link>
  );
}

export default function Layout({ children }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();

  const sidebarInner = (
    <div className="flex h-full flex-col gap-6 p-4">
      <Brand />
      <div className="flex-1 overflow-y-auto pl-1">
        <NavList onNavigate={() => setOpen(false)} />
      </div>
      <div className="space-y-1 border-t border-white/10 pt-3">
        <Link
          to="/developer"
          onClick={() => setOpen(false)}
          className="nav-item"
          activeProps={{ className: cn("nav-item", "nav-item-active") }}
        >
          <UserRound className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          <span>عن المطور</span>
        </Link>
        <button
          type="button"
          onClick={() => logout()}
          className="nav-item w-full text-right hover:text-destructive"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          <span>تسجيل الخروج</span>
        </button>
      </div>
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
        <p className="truncate text-xs font-semibold text-foreground">{user?.full_name || "مستخدم"}</p>
        <p className="truncate text-[11px] text-muted-foreground">{user?.email || ""}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar (right side in RTL) */}
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-72 border-l border-white/10 bg-[hsl(222_45%_5%)]/85 backdrop-blur-2xl lg:block">
        {sidebarInner}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[hsl(222_45%_5%)]/85 px-4 py-3 backdrop-blur-2xl lg:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl border border-white/10 p-2 text-foreground"
          aria-label="القائمة"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 right-0 w-[290px] border-l border-white/10 bg-[hsl(222_45%_5%)]">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute left-3 top-3 rounded-lg border border-white/10 p-1.5 text-muted-foreground"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarInner}
          </aside>
        </div>
      )}

      <main className="lg:mr-72">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}