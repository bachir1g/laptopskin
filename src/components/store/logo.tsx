import Link from "next/link";

export function Logo({ locale, dark = false, className = "" }: { locale: string; dark?: boolean; className?: string }) {
  return (
    <Link href={`/${locale}`} className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="Lamsa">
      <span
        className={`relative grid size-9 place-items-center rounded-[11px] transition-transform duration-300 group-hover:rotate-[-6deg] ${
          dark ? "bg-lime text-ink" : "bg-ink text-lime"
        }`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
          <rect x="4" y="5" width="16" height="11" rx="1.6" />
          <path d="M2.5 19h19l-1.6-2.5H4.1L2.5 19Z" fill="currentColor" stroke="none" />
          <path d="M8.5 10.5c1-1.2 2.2-1.8 3.5-1.8s2.5.6 3.5 1.8" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={`text-[19px] font-bold tracking-tight ${dark ? "text-white" : "text-ink"}`}>Lamsa</span>
        <span className={`mt-1 text-[8.5px] font-semibold uppercase tracking-[0.28em] ${dark ? "text-white/50" : "text-muted"}`}>
          {locale === "ar" ? "لمسة · كسوات لابتوب" : "laptop skins"}
        </span>
      </span>
    </Link>
  );
}
