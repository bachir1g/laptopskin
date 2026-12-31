"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { Logo } from "./logo";
import { SearchBar } from "./search-bar";
import { useCart, useWishlist } from "./providers";
import { Bag, ChevronDown, Heart, Menu, Search, User, X, MapPin, Truck, ArrowRight, Sparkles } from "@/components/ui/icons";

export type HeaderBrand = { slug: string; name: string; accent: string; series: string[]; models: number };
export type HeaderCategory = { key: string; label: string; color: string };

type MegaKey = "brands" | "designs" | null;

export function Header({
  locale,
  dict,
  brands,
  categories,
  announcements,
}: {
  locale: Locale;
  dict: Dictionary;
  brands: HeaderBrand[];
  categories: HeaderCategory[];
  announcements: string[];
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mega, setMega] = useState<MegaKey>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { count, openCart } = useCart();
  const { slugs: wishlist } = useWishlist();

  const L = (p: string) => `/${locale}${p}`;

  useEffect(() => {
    setMobileOpen(false);
    setMega(null);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen || searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen, searchOpen]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMega(null);
        setMobileOpen(false);
        setSearchOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const openMega = (key: MegaKey) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMega(key);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMega(null), 160);
  };

  const localeTargets: { code: Locale; short: string; full: string }[] = [
    { code: "ar", short: "ع", full: "العربية" },
    { code: "fr", short: "FR", full: "Français" },
    { code: "en", short: "EN", full: "English" },
  ];
  const localeHref = (target: Locale) => {
    const parts = pathname.split("/");
    parts[1] = target;
    return parts.join("/") || `/${target}`;
  };

  const isActive = (href: string) => (href === L("") ? pathname === href : pathname.startsWith(href));

  const navLinks: { key: string; href?: string; label: string; mega?: MegaKey }[] = [
    { key: "home", href: L(""), label: dict.nav.home },
    { key: "brands", label: dict.nav.brands, mega: "brands" },
    { key: "designs", label: dict.nav.designs, mega: "designs" },
    { key: "custom", href: L("/custom"), label: dict.nav.custom },
    { key: "finder", href: L("/finder"), label: dict.nav.finder },
    { key: "track", href: L("/track"), label: dict.nav.track },
    { key: "contact", href: L("/support"), label: dict.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-50">
      {announcements.length > 0 ? (
        <div className="overflow-hidden bg-ink text-white/80">
          <div className="flex h-9 items-center">
            <div className="flex w-max animate-marquee-slow items-center gap-10 whitespace-nowrap pe-10 font-mono text-[10.5px] uppercase tracking-[0.14em] hover:[animation-play-state:paused] motion-reduce:animate-none motion-reduce:ps-4">
              {[...announcements, ...announcements].map((msg, i) => (
                <span key={i} className="flex items-center gap-10">
                  {msg}
                  <span className="size-1.5 rotate-45 bg-lime" aria-hidden="true" />
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <div className="nav-glass relative border-b-[1.5px] border-ink">
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <span className="nav-glass-sheen absolute inset-y-0 left-0 w-1/3" />
        </span>
        <div className="container-page relative z-10">
          <div className="flex h-16 items-center gap-3 md:h-[72px] md:gap-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={dict.common.menu}
              aria-expanded={mobileOpen}
              className="-ms-2 grid size-10 place-items-center rounded-full hover:bg-ink/5 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <Logo locale={locale} className="shrink-0" />

            <div className="mx-auto hidden w-full max-w-lg md:block">
              <SearchBar locale={locale} placeholder={dict.common.searchPlaceholder} />
            </div>

            <div className="ms-auto flex items-center gap-0.5 md:gap-1">
              <div className="hidden items-center gap-1 pe-2 text-[11.5px] font-semibold tracking-wide text-ink/70 lg:flex">
                {localeTargets.map((t, i) => (
                  <span key={t.code} className="flex items-center gap-1">
                    {i > 0 ? <span className="text-ink/20">/</span> : null}
                    <Link
                      href={localeHref(t.code)}
                      className={`rounded px-1 py-0.5 uppercase transition-colors hover:text-ink ${t.code === locale ? "text-ink" : ""}`}
                      aria-current={t.code === locale ? "true" : undefined}
                    >
                      {t.short}
                    </Link>
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={dict.common.search}
                className="grid size-10 place-items-center rounded-full hover:bg-ink/5 md:hidden"
              >
                <Search size={20} />
              </button>

              <Link
                href={L("/wishlist")}
                aria-label={dict.common.wishlist}
                className="relative hidden size-10 place-items-center rounded-full hover:bg-ink/5 sm:grid"
              >
                <Heart size={20} />
                {wishlist.length > 0 ? (
                  <span className="absolute end-1 top-1 grid min-w-4 place-items-center rounded-full bg-ink px-1 text-[9px] font-bold text-white">
                    {wishlist.length}
                  </span>
                ) : null}
              </Link>

              <Link
                href={L("/account")}
                aria-label={dict.common.account}
                className="hidden size-10 place-items-center rounded-full hover:bg-ink/5 sm:grid"
              >
                <User size={20} />
              </Link>

              <button
                type="button"
                onClick={openCart}
                aria-label={`${dict.common.cart} (${count})`}
                className="relative grid size-10 place-items-center rounded-full hover:bg-ink/5"
              >
                <Bag size={20} />
                {count > 0 ? (
                  <span className="absolute end-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-lime px-1 text-[10px] font-bold text-ink">
                    {count}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden border-t border-ink/10 lg:block" onMouseLeave={scheduleClose}>
          <div className="container-page">
            <nav aria-label="Main" className="flex h-11 items-center gap-1">
              {navLinks.map((item) =>
                item.mega ? (
                  <button
                    key={item.key}
                    type="button"
                    aria-expanded={mega === item.mega}
                    aria-controls={`mega-${item.mega}`}
                    onMouseEnter={() => openMega(item.mega ?? null)}
                    onClick={() => setMega(mega === item.mega ? null : (item.mega ?? null))}
                    className={`flex h-8 items-center gap-1 rounded-full px-3.5 text-[13px] font-semibold transition-colors hover:bg-ink/5 ${
                      mega === item.mega ? "bg-ink text-white hover:bg-ink" : ""
                    }`}
                  >
                    {item.label}
                    <ChevronDown size={14} className={`transition-transform ${mega === item.mega ? "rotate-180" : ""}`} />
                  </button>
                ) : (
                  <Link
                    key={item.key}
                    href={item.href ?? "#"}
                    onMouseEnter={() => openMega(null)}
                    className={`flex h-8 items-center rounded-full px-3.5 text-[13px] font-semibold transition-colors hover:bg-ink/5 ${
                      item.href && isActive(item.href) ? "bg-vermilion text-white hover:bg-vermilion" : ""
                    }`}
                  >
                    {item.label}
                  </Link>
                ),
              )}
              <span className="ms-auto flex items-center gap-1.5 text-[11.5px] font-medium text-ink/70">
                <MapPin size={13} />
                {dict.footer.deliveryNote}
              </span>
            </nav>
          </div>

          {mega ? (
            <div
              id={`mega-${mega}`}
              onMouseEnter={() => openMega(mega)}
              className="absolute inset-x-0 border-y-[1.5px] border-ink bg-cream shadow-[0_18px_0_rgba(16,20,24,0.08)]"
            >
              <div className="container-page py-7">
                {mega === "brands" ? (
                  <div className="grid grid-cols-12 gap-8">
                    <div className="col-span-7">
                      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                        {dict.finder.brand} · {brands.reduce((n, b) => n + b.models, 0)} {dict.finder.modelsCount}
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {brands.map((b) => (
                          <Link
                            key={b.slug}
                            href={L(`/brands/${b.slug}`)}
                            className="group rounded-xl p-2.5 transition-colors hover:bg-white"
                          >
                            <span className="flex items-center gap-2">
                              <span className="size-2 rounded-full" style={{ backgroundColor: b.accent }} />
                              <span className="text-[13.5px] font-semibold text-ink">{b.name}</span>
                            </span>
                            <span className="mt-1 block truncate text-[11px] text-muted">
                              {b.series.slice(0, 3).join(" · ")}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{dict.nav.designs}</p>
                      <ul className="space-y-1">
                        {[
                          { href: L("/shop"), label: dict.catalog.allDesigns },
                          { href: L("/shop?sort=newest"), label: dict.home.newTitle },
                          { href: L("/shop?sort=popular"), label: dict.home.bestsellersTitle },
                          { href: L("/custom"), label: dict.nav.custom },
                        ].map((l) => (
                          <li key={l.href}>
                            <Link href={l.href} className="block rounded-lg px-2 py-1.5 text-[13px] text-ink-3 hover:bg-white hover:text-ink">
                              {l.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="col-span-3">
                      <Link href={L("/finder")} className="group relative flex h-full min-h-44 flex-col justify-between overflow-hidden rounded-2xl bg-ink p-5 text-white">
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink">
                            <Sparkles size={12} /> {dict.finder.title}
                          </span>
                          <p className="mt-3 text-lg font-semibold leading-snug">{dict.home.finderSubtitle}</p>
                        </div>
                        <span className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-lime">
                          {dict.finder.chooseModel}
                          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                        </span>
                        <span aria-hidden="true" className="absolute -end-6 -top-6 size-24 rounded-full bg-lime/10" />
                        <span aria-hidden="true" className="absolute -bottom-8 -start-4 size-28 rounded-full bg-lime/10" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-12 gap-8">
                    <div className="col-span-7">
                      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{dict.catalog.category}</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {categories.map((c) => (
                          <Link
                            key={c.key}
                            href={L(`/shop?category=${c.key}`)}
                            className="group flex items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-2 transition-colors hover:border-ink/15 hover:bg-white"
                          >
                            <span className="size-6 rounded-lg border border-ink/20" style={{ backgroundColor: c.color }} />
                            <span className="text-[13.5px] font-medium">{c.label}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{dict.common.sort}</p>
                      <ul className="space-y-1">
                        {[
                          { href: L("/shop?sort=popular"), label: dict.catalog.sortPopular },
                          { href: L("/shop?sort=newest"), label: dict.catalog.sortNewest },
                          { href: L("/shop?sort=price_asc"), label: dict.catalog.sortPriceAsc },
                          { href: L("/shop?sort=price_desc"), label: dict.catalog.sortPriceDesc },
                        ].map((l) => (
                          <li key={l.href}>
                            <Link href={l.href} className="block rounded-lg px-2 py-1.5 text-[13px] text-ink-3 hover:bg-white hover:text-ink">
                              {l.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="col-span-3 grid gap-3">
                      <Link href={L("/custom")} className="group flex flex-col justify-between rounded-2xl border-[1.5px] border-ink bg-lime p-5 text-ink shadow-[4px_4px_0_#101418]">
                        <div>
                          <p className="eyebrow text-lime-ink">{dict.custom.title}</p>
                          <p className="display-title mt-2 text-lg leading-snug">{dict.home.customText.slice(0, 74)}…</p>
                        </div>
                        <span className="mt-3 inline-flex items-center gap-2 text-[13px] font-semibold">
                          {dict.custom.addToCart}
                          <ArrowRight size={15} className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                        </span>
                      </Link>
                      <Link href={L("/shop")} className="group flex items-center justify-between rounded-2xl border border-ink/12 bg-white px-5 py-4 text-sm font-semibold">
                        {dict.catalog.allDesigns}
                        <ArrowRight size={16} className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {searchOpen ? (
        <div className="fixed inset-0 z-[85] bg-paper md:hidden">
          <div className="container-page flex items-center gap-2 py-3">
            <SearchBar locale={locale} placeholder={dict.common.searchPlaceholder} autoFocus onNavigate={() => setSearchOpen(false)} className="flex-1" />
            <button type="button" onClick={() => setSearchOpen(false)} aria-label={dict.common.close} className="grid size-10 place-items-center rounded-full hover:bg-ink/5">
              <X size={22} />
            </button>
          </div>
        </div>
      ) : null}

      {mobileOpen ? (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.common.menu}
            className="absolute inset-y-0 start-0 flex w-[88%] max-w-sm flex-col bg-paper shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
              <Logo locale={locale} />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label={dict.common.close} className="grid size-10 place-items-center rounded-full hover:bg-ink/5">
                <X size={22} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              <nav aria-label="Mobile" className="space-y-0.5">
                {[
                  { href: L(""), label: dict.nav.home },
                  { href: L("/shop"), label: dict.nav.shop },
                  { href: L("/finder"), label: dict.nav.finder },
                  { href: L("/custom"), label: dict.nav.custom },
                  { href: L("/track"), label: dict.nav.track },
                  { href: L("/account"), label: dict.nav.account },
                  { href: L("/support"), label: dict.nav.contact },
                  { href: L("/wishlist"), label: dict.common.wishlist },
                ].map((l) => (
                  <Link key={l.href} href={l.href} className="flex h-12 items-center rounded-xl px-3 text-[15px] font-medium hover:bg-ink/5">
                    {l.label}
                  </Link>
                ))}
              </nav>

              <details className="group mt-3 rounded-xl border border-ink/10">
                <summary className="flex h-12 cursor-pointer list-none items-center justify-between px-3 text-[15px] font-medium">
                  {dict.nav.brands}
                  <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-2 gap-1 p-2 pt-0">
                  {brands.map((b) => (
                    <Link key={b.slug} href={L(`/brands/${b.slug}`)} className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-sm hover:bg-ink/5">
                      <span className="size-2 rounded-full" style={{ backgroundColor: b.accent }} />
                      {b.name}
                    </Link>
                  ))}
                </div>
              </details>

              <details className="group mt-2 rounded-xl border border-ink/10">
                <summary className="flex h-12 cursor-pointer list-none items-center justify-between px-3 text-[15px] font-medium">
                  {dict.nav.designs}
                  <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-2 gap-1 p-2 pt-0">
                  {categories.map((c) => (
                    <Link key={c.key} href={L(`/shop?category=${c.key}`)} className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-sm hover:bg-ink/5">
                      <span className="size-2.5 rounded" style={{ backgroundColor: c.color }} />
                      {c.label}
                    </Link>
                  ))}
                </div>
              </details>

              <div className="mt-5 border-t border-ink/10 pt-4">
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{dict.common.language}</p>
                <div className="flex gap-1.5 px-2">
                  {localeTargets.map((t) => (
                    <Link
                      key={t.code}
                      href={localeHref(t.code)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${t.code === locale ? "bg-ink text-white" : "border border-ink/15"}`}
                    >
                      {t.full}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <div className="border-t border-ink/10 p-4">
              <Link href={L("/finder")} className="flex h-12 items-center justify-center gap-2 rounded-full bg-lime text-sm font-semibold text-ink">
                <Truck size={17} />
                {dict.finder.title}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
