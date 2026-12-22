"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { Bag, Chat, Home, Laptop, Phone, Search, X } from "@/components/ui/icons";
import { useCart } from "./providers";

function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2.1 22l5.36-1.4a9.8 9.8 0 0 0 4.58 1.16h.01c5.43 0 9.84-4.4 9.84-9.84 0-2.63-1.02-5.1-2.88-6.96A9.78 9.78 0 0 0 12.04 2Zm0 17.94a8.1 8.1 0 0 1-4.14-1.13l-.3-.18-3.07.8.82-3-.2-.3a8.06 8.06 0 0 1-1.24-4.29 8.12 8.12 0 0 1 8.13-8.12c2.17 0 4.21.85 5.74 2.38a8.07 8.07 0 0 1 2.38 5.75 8.13 8.13 0 0 1-8.12 8.09Zm4.46-6.07c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06-.24-.12-1.03-.38-1.96-1.21-.72-.64-1.21-1.44-1.35-1.68-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.81-.2-.47-.4-.4-.55-.41h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.52.1.46-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z" />
    </svg>
  );
}

export function ContactWidget({
  locale,
  dict,
  whatsapp,
  phone,
}: {
  locale: Locale;
  dict: Dictionary;
  whatsapp: string;
  phone: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const hasStickyBar = /\/(product|custom|checkout)(\/|$)/.test(pathname);
  if (hasStickyBar) return null;

  return (
    <div className="fixed bottom-24 end-4 z-40 hidden flex-col items-end gap-2 md:bottom-6 md:end-6 md:flex">
      {open ? (
        <div className="w-72 animate-fade-up rounded-2xl border border-line bg-white p-4 shadow-2xl">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold">{dict.support.title}</p>
              <p className="mt-0.5 text-[11.5px] text-muted">{dict.support.replyTime}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={dict.common.close} className="grid size-7 place-items-center rounded-full hover:bg-ink/5">
              <X size={15} />
            </button>
          </div>
          <div className="mt-3 space-y-1.5">
            {whatsapp ? (
              <a
                href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl bg-[#25D366]/10 px-3 py-2.5 text-[13px] font-medium text-[#128C4A]"
              >
                <WhatsAppIcon size={17} />
                {dict.common.whatsapp}
              </a>
            ) : (
              <p className="rounded-xl bg-paper-2 px-3 py-2.5 text-[11.5px] text-muted">{dict.support.whatsappNote}</p>
            )}
            {phone ? (
              <a href={`tel:${phone}`} className="flex items-center gap-2.5 rounded-xl bg-paper-2 px-3 py-2.5 text-[13px] font-medium" dir="ltr">
                <Phone size={16} />
                {phone}
              </a>
            ) : null}
            <Link href={`/${locale}/support`} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl bg-paper-2 px-3 py-2.5 text-[13px] font-medium">
              <Chat size={16} />
              {dict.support.title}
            </Link>
            <Link href={`/${locale}/track`} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl bg-paper-2 px-3 py-2.5 text-[13px] font-medium">
              <Bag size={16} />
              {dict.track.title}
            </Link>
          </div>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={dict.support.title}
        className="grid size-12 place-items-center rounded-full bg-ink text-lime shadow-xl transition-transform hover:scale-105 active:scale-95"
      >
        {open ? <X size={21} /> : <WhatsAppIcon size={21} />}
      </button>
    </div>
  );
}

export function MobileTabBar({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const pathname = usePathname();
  const { openCart, count } = useCart();
  const items = [
    { href: `/${locale}`, label: dict.nav.home, icon: Home, exact: true },
    { href: `/${locale}/shop`, label: dict.nav.designs, icon: Search },
    { href: `/${locale}/finder`, label: dict.finder.title, icon: Laptop },
    { href: `/${locale}/support`, label: dict.support.title, icon: Chat },
  ];
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));
  return (
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-[45] border-t border-ink/10 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <div className="grid h-16 grid-cols-5">
        {items.slice(0, 3).map((it) => (
          <Link key={it.href} href={it.href} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${isActive(it.href, it.exact) ? "text-ink" : "text-muted"}`}>
            <it.icon size={21} />
            <span className="max-w-full truncate px-1">{it.label}</span>
          </Link>
        ))}
        <button type="button" onClick={openCart} className="relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted">
          <span className="relative">
            <Bag size={21} />
            {count > 0 ? (
              <span className="absolute -end-2 -top-1.5 grid min-w-4 place-items-center rounded-full bg-lime px-1 text-[9px] font-bold text-ink">{count}</span>
            ) : null}
          </span>
          {dict.common.cart}
        </button>
        <Link href={items[3].href} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${isActive(items[3].href) ? "text-ink" : "text-muted"}`}>
          <Chat size={21} />
          {dict.nav.contact}
        </Link>
      </div>
    </nav>
  );
}
