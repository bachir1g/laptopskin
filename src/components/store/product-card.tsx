"use client";

import Link from "next/link";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatDZD } from "@/lib/money";
import { DesignArt, LaptopMockup } from "@/components/ui/design-visual";
import { Bag, Heart, Plus, X } from "@/components/ui/icons";
import { useCart, useToast, useWishlist } from "./providers";

export type ProductCardData = {
  productId: number;
  designId: number;
  slug: string;
  title: string;
  basePrice: number;
  compareAt: number | null;
  category: string;
  badge: string | null;
  palette?: string[];
};

export type QuickModel = { id: number; name: string; brand: string };

export function ProductCard({
  product,
  locale,
  dict,
  models,
  defaultMaterialId,
  defaultMaterialName,
  categoryLabel,
}: {
  product: ProductCardData;
  locale: Locale;
  dict: Dictionary;
  models: QuickModel[];
  defaultMaterialId: number;
  defaultMaterialName: string;
  categoryLabel: string;
}) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const wishlist = useWishlist();
  const [quickOpen, setQuickOpen] = useState(false);
  const [modelId, setModelId] = useState<number | "">("");
  const wished = wishlist.has(product.slug);
  const href = `/${locale}/product/${product.slug}`;
  const discount =
    product.compareAt && product.compareAt > product.basePrice
      ? Math.round((1 - product.basePrice / product.compareAt) * 100)
      : null;

  const addQuick = () => {
    const model = models.find((m) => m.id === modelId);
    if (!model) return;
    addItem({
      key: crypto.randomUUID(),
      kind: "product",
      productId: product.productId,
      designId: product.designId,
      slug: product.slug,
      title: product.title,
      modelId: model.id,
      modelLabel: `${model.brand} · ${model.name}`,
      coverage: "top_lid",
      materialId: defaultMaterialId,
      materialName: defaultMaterialName,
      unitPrice: product.basePrice,
      quantity: 1,
    });
    toast(dict.product.addedToCart, "success");
    setQuickOpen(false);
    setModelId("");
  };

  return (
    <>
      <article className="group relative flex flex-col">
        <div className="relative overflow-hidden rounded-[22px] border border-ink/10 bg-white/55 shadow-[0_20px_45px_-30px_rgba(16,20,24,0.45)] backdrop-blur-sm transition-shadow duration-300 group-hover:shadow-[0_28px_60px_-30px_rgba(16,20,24,0.5)]">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: `radial-gradient(85% 65% at 50% 20%, color-mix(in srgb, ${product.palette?.[1] ?? product.palette?.[0] ?? "#D9D2C3"} 30%, transparent) 0%, transparent 72%)`,
            }}
          />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/[0.06] to-transparent" />
          <Link href={href} aria-label={product.title} className="relative block aspect-[4/3]">
            <div className="absolute inset-0 transition-opacity duration-500 group-hover:opacity-0">
              <LaptopMockup slug={product.slug} alt={product.title} className="h-full w-full p-3" />
            </div>
            <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
              <DesignArt slug={product.slug} alt="" className="h-full w-full" />
            </div>
          </Link>

          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-1">
            <div className="flex flex-col items-start gap-1">
              {discount ? (
                <span className="rounded-full bg-clay-deep px-2 py-0.5 text-[10px] font-bold text-white">-{discount}%</span>
              ) : null}
              {product.badge ? (
                <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-lime">
                  {product.badge}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              aria-label={wished ? dict.product.wishlisted : dict.product.addToWishlist}
              aria-pressed={wished}
              onClick={() => {
                const now = wishlist.toggle(product.slug);
                toast(
                  now
                    ? `${product.title} · ${dict.product.addToWishlist}`
                    : `${product.title} · ${dict.common.remove}`,
                  "success",
                );
              }}
              className={`grid size-8 place-items-center rounded-full border backdrop-blur transition-colors ${
                wished ? "border-ink bg-ink text-lime" : "border-white/60 bg-white/80 text-ink hover:bg-white"
              }`}
            >
              <Heart size={15} fill={wished ? "currentColor" : "none"} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            aria-label={`${dict.common.addToCart} - ${product.title}`}
            className="absolute bottom-2.5 end-2.5 grid size-9 place-items-center rounded-full bg-ink text-white shadow-md transition-all hover:scale-105 hover:bg-lime hover:text-ink"
          >
            <Plus size={17} />
          </button>
        </div>

        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[14px] font-semibold">
              <Link href={href} className="hover:underline underline-offset-4">
                {product.title}
              </Link>
            </h3>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {categoryLabel} · {models.length} {dict.finder.modelsCount}
            </p>
          </div>
          <div className="shrink-0 text-end">
            <p className="text-[13.5px] font-bold">{formatDZD(product.basePrice, locale)}</p>
            {product.compareAt && product.compareAt > product.basePrice ? (
              <p className="text-[11px] text-muted line-through">{formatDZD(product.compareAt, locale)}</p>
            ) : null}
          </div>
        </div>
      </article>

      {quickOpen ? (
        <div className="fixed inset-0 z-[85] flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={dict.common.addToCart}>
          <button type="button" aria-label={dict.common.close} className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={() => setQuickOpen(false)} />
          <div className="relative w-full max-w-sm animate-fade-up rounded-3xl bg-paper p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <DesignArt slug={product.slug} alt="" className="size-14 overflow-hidden rounded-xl border border-ink/10" />
                <div>
                  <p className="text-sm font-semibold">{product.title}</p>
                  <p className="text-[11.5px] text-muted">{formatDZD(product.basePrice, locale)}</p>
                </div>
              </div>
              <button type="button" onClick={() => setQuickOpen(false)} aria-label={dict.common.close} className="grid size-8 place-items-center rounded-full hover:bg-ink/5">
                <X size={17} />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block text-[12.5px] font-medium" htmlFor="quick-model">
                {dict.product.chooseModel}
              </label>
              <select
                id="quick-model"
                value={modelId}
                onChange={(e) => setModelId(e.target.value ? Number(e.target.value) : "")}
                className="h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm"
              >
                <option value="">{dict.finder.chooseModel}</option>
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.brand} · {m.name}
                  </option>
                ))}
              </select>
              <p className="rounded-xl bg-paper-2 px-3 py-2 text-[11.5px] text-muted">
                {dict.product.coverage}: {dict.product.specsDimension} · Top lid · {defaultMaterialName}
              </p>
              <button
                type="button"
                disabled={!modelId}
                onClick={addQuick}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white disabled:opacity-40"
              >
                <Bag size={16} />
                {dict.common.addToCart}
              </button>
              <Link href={href} className="block text-center text-[12px] font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
                {dict.common.seeMore}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
