import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  UserRound,
  Copy,
  Mail,
  MessageCircle,
  Linkedin,
  Youtube,
  Twitter,
  Instagram,
  Facebook,
  Send,
  Ghost,
  Music2,
  MessagesSquare,
  Gamepad2,
  ExternalLink,
  MapPin,
  QrCode,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui-shared/PageBits";
import { Image } from "@/components/ui/image";

export const Route = createFileRoute("/_authed/developer")({
  component: DeveloperPage,
});

const DEVELOPER = {
  name: "Yousef Z. A. Shaheen",
  location: "Jordan 🇯🇴",
  photo: "https://i.postimg.cc/BZgLGbcW/IMG-20261229-054508-168.jpg",
  whatsapp: "https://wa.link/lc6f5w",
  qr: "https://i.postimg.cc/5ykf06Fn/Whats-App-QR.jpg",
  emails: [
    { label: "Gmail", address: "shaheen.group000@gmail.com", href: "https://mail.google.com/mail/?view=cm&fs=1&to=shaheen.group000@gmail.com" },
    { label: "Yahoo", address: "shaheen.group000@yahoo.com", href: "https://compose.mail.yahoo.com/?to=shaheen.group000@yahoo.com" },
  ],
  socials: [
    { label: "WhatsApp", handle: "محادثة مباشرة", href: "https://wa.link/lc6f5w", icon: MessageCircle, tone: "text-emerald-400" },
    { label: "LinkedIn", handle: "yousef-z", href: "https://www.linkedin.com/in/yousef-z-445aba414", icon: Linkedin, tone: "text-sky-400" },
    { label: "YouTube", handle: "@shaheenos", href: "https://youtube.com/@shaheenos", icon: Youtube, tone: "text-rose-400" },
    { label: "X / Twitter", handle: "@You_sh94", href: "https://x.com/You_sh94", icon: Twitter, tone: "text-slate-300" },
    { label: "Threads", handle: "@1.0_v_", href: "https://www.threads.com/@1.0_v_?invite=0", icon: MessagesSquare, tone: "text-slate-300" },
    { label: "Snapchat", handle: "fi1_oo", href: "https://www.snapchat.com/add/fi1_oo?share_id=ez2rePla17Q&locale=ar-JO", icon: Ghost, tone: "text-yellow-300" },
    { label: "Telegram — المطور", handle: "@B0SS_S1", href: "https://t.me/B0SS_S1", icon: Send, tone: "text-sky-400" },
    { label: "Telegram — الدعم", handle: "@fi1_oo", href: "https://t.me/fi1_oo", icon: Send, tone: "text-cyan-300" },
    { label: "TikTok", handle: "@zix8ii", href: "https://www.tiktok.com/@zix8ii", icon: Music2, tone: "text-fuchsia-400" },
    { label: "Instagram", handle: "*88.1*", href: "https://www.instagram.com/*88.1*?fqnt=MXR1ZHdtcXVmZW5vbg==", icon: Instagram, tone: "text-pink-400" },
    { label: "Facebook", handle: "Shaheen", href: "https://www.facebook.com/share/19u4QUKFTL/", icon: Facebook, tone: "text-blue-400" },
    { label: "Discord", handle: "kgwKFPTmZE", href: "https://discord.gg/kgwKFPTmZE", icon: Gamepad2, tone: "text-indigo-400" },
  ],
};

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success("تم النسخ");
          setTimeout(() => setCopied(false), 1600);
        } catch {
          toast.error("تعذر النسخ");
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />} {label}
    </button>
  );
}

function DeveloperPage() {
  return (
    <div>
      <PageHeader title="ABOUT THE DEVELOPER — معلومات المطور" subtitle="بطاقة تعريفية وروابط التواصل الرسمية" icon={UserRound} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="glass-card overflow-hidden xl:col-span-2">
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start">
            <div className="relative h-40 w-40 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-primary/30 to-accent/30">
              <div className="absolute inset-0 flex items-center justify-center text-3xl font-black text-white/40">YS</div>
              <Image src={DEVELOPER.photo} alt="صورة المطور Yousef Z. A. Shaheen" fittingType="fill" className="relative h-40 w-40" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-xl font-extrabold text-foreground">{DEVELOPER.name}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" /> الإقامة: {DEVELOPER.location}
              </p>
              <p className="mt-3 text-sm leading-7 text-foreground/85">
                مرحباً بك، أنا {DEVELOPER.name}، مطور ومهتم بالتقنية والبرمجيات والحلول الرقمية. يمكنك التواصل معي ومتابعة حساباتي الرسمية من خلال الروابط التالية.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={DEVELOPER.photo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
                  <ExternalLink className="h-3.5 w-3.5" /> فتح الصورة بحجم كامل
                </a>
                <CopyButton value={DEVELOPER.name} label="نسخ الاسم" />
              </div>
            </div>
          </div>
        </section>

        <section className="glass-card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-heading text-sm font-bold text-foreground">
            <QrCode className="h-4 w-4 text-emerald-400" /> رمز واتساب
          </h2>
          <div className="mx-auto w-full max-w-[220px] overflow-hidden rounded-xl border border-white/15 bg-white p-2">
            <Image src={DEVELOPER.qr} alt="رمز QR لمحادثة واتساب" fittingType="fit" className="h-[200px] w-full" />
          </div>
          <a href={DEVELOPER.qr} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
            <ExternalLink className="h-3.5 w-3.5" /> فتح الرمز بحجم كامل
          </a>
          <a href={DEVELOPER.whatsapp} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500">
            <MessageCircle className="h-4 w-4" /> فتح محادثة واتساب
          </a>
        </section>
      </div>

      <section className="mt-5">
        <h2 className="mb-3 font-heading text-sm font-bold text-foreground">حسابات التواصل الاجتماعي</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {DEVELOPER.socials.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-card group flex items-center gap-3 p-4 transition hover:border-white/25 hover:bg-white/[0.06]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                <social.icon className={`h-[18px] w-[18px] ${social.tone}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">{social.label}</p>
                <p className="truncate text-[11px] text-muted-foreground" dir="ltr">{social.handle}</p>
              </div>
              <ExternalLink className="h-4 w-4 text-muted-foreground transition group-hover:text-foreground" />
            </a>
          ))}
        </div>
      </section>

      <section className="glass-card mt-5 p-5">
        <h2 className="mb-3 flex items-center gap-2 font-heading text-sm font-bold text-foreground">
          <Mail className="h-4 w-4 text-primary" /> البريد الإلكتروني
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DEVELOPER.emails.map((email) => (
            <div key={email.label} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[11px] font-semibold text-muted-foreground">{email.label}</p>
              <p className="mt-1 text-sm font-semibold text-foreground" dir="ltr">{email.address}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={email.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/25">
                  <Mail className="h-3.5 w-3.5" /> إرسال بريد
                </a>
                <CopyButton value={email.address} label="نسخ البريد" />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={DEVELOPER.socials.find((s) => s.label === "Telegram — الدعم").href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
            <Send className="h-3.5 w-3.5" /> قناة الدعم
          </a>
          <a href="https://t.me/B0SS_S1" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-white/5">
            <Send className="h-3.5 w-3.5" /> حساب المطور على تيليجرام
          </a>
        </div>
      </section>

      <p className="mt-6 text-center text-[11px] text-muted-foreground">
        SHAHEEN PUBLISHER · تطوير {DEVELOPER.name} · {DEVELOPER.location}
      </p>
    </div>
  );
}