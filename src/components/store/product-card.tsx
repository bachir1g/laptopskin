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
  /** Primary gallery photo, when the design has real product shots. */
  image?: { src: string; alt: string } | null;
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

  const palette = product.palette ?? [];
  const accent = palette[1] ?? "#D9F24A";
  const deep = palette[0] ?? "#101418";
  const index = String(product.designId).padStart(2, "0");

  return (
    <>
      <article className="group relative flex flex-col" data-product-card={product.slug}>
        <div className="ink-card ink-card-hover relative overflow-hidden rounded-[24px]">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: `radial-gradient(90% 75% at 50% 18%, color-mix(in srgb, ${accent} 38%, transparent) 0%, transparent 70%), linear-gradient(160deg, #FBF8F1 0%, ${palette[0] ? `color-mix(in srgb, ${deep} 8%, #FBF8F1)` : "#F1EBDD"} 100%)`,
            }}
          />
          <div aria-hidden="true" className="bg-dots-ink absolute inset-0 opacity-60" />
          <span
            aria-hidden="true"
            className="display-title pointer-events-none absolute -bottom-5 end-2 select-none text-[92px] leading-none text-ink/[0.07]"
          >
            {index}
          </span>

          <Link href={href} aria-label={product.title} className="relative block aspect-[4/3]">
            <div className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:scale-[1.03]">
              {product.image?.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.image.src}
                  alt={product.image.alt || product.title}
                  data-product-art
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <LaptopMockup slug={product.slug} alt={product.title} className="h-full w-full p-2.5" />
              )}
            </div>
          </Link>

          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-1">
            <div className="flex flex-col items-start gap-1.5">
              {discount ? (
                <span className="sticker !bg-vermilion !text-white">-{discount}%</span>
              ) : null}
              {product.badge ? <span className="sticker">{product.badge}</span> : null}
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
              className={`pointer-events-auto grid size-9 place-items-center rounded-full border-[1.5px] border-ink transition-all hover:-translate-y-0.5 ${
                wished ? "bg-ink text-lime" : "bg-cream text-ink hover:bg-lime"
              }`}
            >
              <Heart size={15} fill={wished ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
            <span className="eyebrow rounded-full border border-ink/20 bg-cream/85 px-2.5 py-1 text-[9px] text-ink/70 backdrop-blur-sm">
              {categoryLabel}
            </span>
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              aria-label={`${dict.common.addToCart} - ${product.title}`}
              className="pointer-events-auto grid size-10 place-items-center rounded-full border-[1.5px] border-ink bg-vermilion text-white transition-all hover:scale-105 hover:bg-lime hover:text-ink"
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex items-start justify-between gap-3 px-0.5">
          <div className="min-w-0">
            <h3 className="display-title truncate text-[19px] leading-tight">
              <Link href={href} className="transition-colors hover:text-vermilion">
                {product.title}
              </Link>
            </h3>
            <p className="mt-1 text-[11.5px] text-muted">
              {models.length} {dict.finder.modelsCount} · {dict.product.compatibility}
            </p>
          </div>
          <div className="shrink-0 text-end">
            <p className="text-[14px] font-bold tabular-nums">{formatDZD(product.basePrice, locale)}</p>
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
