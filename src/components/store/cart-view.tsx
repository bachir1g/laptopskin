"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatDZD } from "@/lib/money";
import { COVERAGE_LABELS } from "@/lib/print";
import { DesignArt } from "@/components/ui/design-visual";
import { useCart } from "./providers";
import { Bag, Minus, Plus, Trash, X, ArrowRight } from "@/components/ui/icons";

export function CartView({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { items, subtotal, promo, setPromo, removeItem, setQuantity, count } = useCart();
  const [promoInput, setPromoInput] = useState(promo);
  const [promoInfo, setPromoInfo] = useState<{ valid: boolean; percent?: number } | null>(null);
  const [checking, setChecking] = useState(false);

  async function checkPromo(code: string) {
    if (!code.trim()) {
      setPromoInfo(null);
      return;
    }
    setChecking(true);
    try {
      const res = await fetch(`/api/promo?code=${encodeURIComponent(code)}`);
      setPromoInfo(await res.json());
    } catch {
      setPromoInfo({ valid: false });
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (promo) checkPromo(promo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const discount = promoInfo?.valid && promoInfo.percent ? Math.round((subtotal * promoInfo.percent) / 100) : 0;

  const covLabel = (key: string) => {
    const l = COVERAGE_LABELS[key];
    return l ? l[locale] : key;
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-paper-2 text-muted">
          <Bag size={32} />
        </span>
        <h1 className="text-2xl font-semibold">{dict.cart.title}</h1>
        <p className="text-sm text-muted">{dict.cart.empty}</p>
        <Link href={`/${locale}/shop`} className="mt-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">
          {dict.cart.emptyCta}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{dict.cart.title}</h1>
        <span className="text-[12px] text-muted">{dict.cart.items.replace("{count}", String(count))}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.key} className="flex gap-3 rounded-2xl border border-ink/10 bg-white/60 p-3">
              <div className="w-24 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-paper-2">
                {item.svg ? <DesignArt svg={item.svg} alt={item.title} className="aspect-[4/3]" /> : <div className="grid aspect-[4/3] place-items-center text-[10px] text-muted">IMG</div>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold">{item.title}</p>
                    <p className="truncate text-[11.5px] text-muted">{item.modelLabel}</p>
                    <p className="text-[11.5px] text-muted">{covLabel(item.coverage)} · {item.materialName}</p>
                    {item.customText ? <p className="truncate text-[11.5px] text-muted">“{item.customText}”</p> : null}
                  </div>
                  <button type="button" onClick={() => removeItem(item.key)} aria-label={dict.common.remove} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-danger">
                    <Trash size={15} />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex h-8 items-center rounded-full border border-ink/15">
                    <button type="button" onClick={() => setQuantity(item.key, item.quantity - 1)} aria-label="-" className="grid size-8 place-items-center"><Minus size={13} /></button>
                    <span className="min-w-6 text-center text-[12px] font-semibold">{item.quantity}</span>
                    <button type="button" onClick={() => setQuantity(item.key, item.quantity + 1)} aria-label="+" className="grid size-8 place-items-center"><Plus size={13} /></button>
                  </div>
                  <p className="text-[14px] font-bold">{formatDZD(item.unitPrice * item.quantity, locale)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-ink/10 bg-white/60 p-4">
            <p className="text-[12.5px] font-semibold">{dict.cart.promo}</p>
            <div className="mt-2 flex gap-1.5">
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="LAMSA10"
                className="h-10 min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-3 text-[12.5px] uppercase"
              />
              <button
                type="button"
                disabled={checking}
                onClick={async () => {
                  setPromo(promoInput);
                  await checkPromo(promoInput);
                }}
                className="h-10 shrink-0 rounded-full bg-ink px-4 text-[12px] font-semibold text-white disabled:opacity-50"
              >
                {dict.cart.promoApply}
              </button>
            </div>
            {promoInfo ? (
              promoInfo.valid ? (
                <p className="mt-2 flex items-center gap-1 text-[11.5px] font-medium text-success">
                  <span>{dict.cart.promoApplied.replace("{code}", promoInput)}</span>
                  <span>-{promoInfo.percent}%</span>
                  <button type="button" aria-label={dict.cart.promoRemove} onClick={() => { setPromo(""); setPromoInput(""); setPromoInfo(null); }} className="ms-1 text-muted hover:text-ink"><X size={12} /></button>
                </p>
              ) : (
                <p className="mt-2 text-[11.5px] font-medium text-danger">{dict.cart.promoInvalid}</p>
              )
            ) : null}
          </div>

          <div className="rounded-2xl border border-ink/10 bg-white/60 p-4">
            <p className="text-[13px] font-semibold">{dict.cart.summary}</p>
            <dl className="mt-3 space-y-1.5 text-[12.5px]">
              <div className="flex justify-between"><dt className="text-muted">{dict.common.subtotal}</dt><dd className="font-medium">{formatDZD(subtotal, locale)}</dd></div>
              {discount > 0 ? (
                <div className="flex justify-between text-success"><dt>{dict.common.discount}</dt><dd className="font-medium">-{formatDZD(discount, locale)}</dd></div>
              ) : null}
              <div className="flex justify-between"><dt className="text-muted">{dict.common.delivery}</dt><dd className="text-[11.5px] text-muted">{dict.cart.shippingNote}</dd></div>
              <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 text-[14px] font-bold"><dt>{dict.cart.continueToCheckout}</dt><dd>{formatDZD(subtotal - discount, locale)}</dd></div>
            </dl>
            <Link href={`/${locale}/checkout`} className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white hover:bg-ink-2">
              {dict.cart.checkout}
              <ArrowRight size={16} className="rtl:rotate-180" />
            </Link>
            <Link href={`/${locale}/shop`} className="mt-2 flex h-10 items-center justify-center rounded-full text-[12.5px] font-medium text-muted hover:text-ink">
              {dict.cart.continueShopping}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
