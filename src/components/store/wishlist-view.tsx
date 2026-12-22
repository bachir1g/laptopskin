"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatDZD } from "@/lib/money";
import { DesignArt } from "@/components/ui/design-visual";
import { useToast, useWishlist } from "./providers";
import { Heart, Trash, ArrowRight } from "@/components/ui/icons";

type WishItem = { slug: string; titleFr: string; titleAr: string; titleEn: string; basePrice: number; category: string };

export function WishlistView({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { slugs, toggle } = useWishlist();
  const { toast } = useToast();
  const [items, setItems] = useState<WishItem[] | null>(null);

  useEffect(() => {
    if (slugs.length === 0) {
      setItems([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/designs?slugs=${encodeURIComponent(slugs.join(","))}`)
      .then((r) => r.json())
      .then((data: { items: WishItem[] }) => {
        if (!cancelled) setItems(data.items ?? []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slugs.join(",")]);

  const title = (i: WishItem) => (locale === "ar" ? i.titleAr : locale === "en" ? i.titleEn : i.titleFr);

  if (items === null) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-48 rounded-2xl" />)}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <span className="grid size-18 place-items-center rounded-full bg-paper-2 text-muted"><Heart size={28} /></span>
        <p className="text-sm text-muted">{dict.common.wishlist} · 0</p>
        <Link href={`/${locale}/shop`} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">{dict.cart.emptyCta}</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.slug} className="group overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
          <Link href={`/${locale}/product/${item.slug}`}>
            <DesignArt slug={item.slug} alt={title(item)} className="aspect-[4/3]" />
          </Link>
          <div className="flex items-center justify-between gap-2 p-3">
            <div className="min-w-0">
              <Link href={`/${locale}/product/${item.slug}`} className="block truncate text-[13px] font-semibold hover:underline">{title(item)}</Link>
              <p className="text-[11.5px] text-muted">{formatDZD(item.basePrice, locale)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={dict.common.remove}
                onClick={() => {
                  toggle(item.slug);
                  toast(`${title(item)} · ${dict.common.remove}`, "success");
                }}
                className="grid size-8 place-items-center rounded-full border border-ink/15 text-muted hover:border-danger hover:text-danger"
              >
                <Trash size={13} />
              </button>
              <Link href={`/${locale}/product/${item.slug}`} aria-label={dict.common.seeMore} className="grid size-8 place-items-center rounded-full bg-ink text-white">
                <ArrowRight size={13} className="rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
