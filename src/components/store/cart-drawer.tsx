"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { useCart } from "./providers";
import { DesignArt } from "@/components/ui/design-visual";
import { Bag, Minus, Plus, Trash, X } from "@/components/ui/icons";
import { formatDZD } from "@/lib/money";
import { COVERAGE_LABELS } from "@/lib/print";

export function CartDrawer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { items, isOpen, closeCart, removeItem, setQuantity, subtotal, count } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, closeCart]);

  const covLabel = (key: string) => {
    const l = COVERAGE_LABELS[key];
    return l ? l[locale] : key;
  };

  return (
    <div className={`fixed inset-0 z-[75] ${isOpen ? "" : "pointer-events-none"}`} aria-hidden={!isOpen}>
      <button
        type="button"
        tabIndex={isOpen ? 0 : -1}
        aria-label={dict.common.close}
        onClick={closeCart}
        className={`absolute inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={dict.cart.title}
        className={`absolute inset-y-0 end-0 flex w-full max-w-md flex-col bg-paper shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? "translate-x-0" : "translate-x-full rtl:-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Bag size={19} />
            {dict.cart.title}
            {count > 0 ? <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">{count}</span> : null}
          </h2>
          <button type="button" onClick={closeCart} aria-label={dict.common.close} className="grid size-9 place-items-center rounded-full hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-paper-2 text-muted">
              <Bag size={26} />
            </span>
            <p className="text-sm text-muted">{dict.cart.empty}</p>
            <Link
              href={`/${locale}/shop`}
              onClick={closeCart}
              className="mt-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white"
            >
              {dict.cart.emptyCta}
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-ink/10 overflow-y-auto px-4">
              {items.map((item) => (
                <li key={item.key} className="flex gap-3 py-4">
                  <div className="w-20 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-paper-2">
                    {item.artworkPath ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/files/${item.artworkPath}`} alt={item.title} className="aspect-[4/3] h-full w-full object-cover" />
                    ) : item.svg ? (
                      <DesignArt svg={item.svg} alt={item.title} className="aspect-[4/3]" />
                    ) : item.slug ? (
                      <DesignArt slug={item.slug} alt={item.title} className="aspect-[4/3]" />
                    ) : (
                      <div className="grid aspect-[4/3] place-items-center text-[10px] text-muted">IMG</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-[13.5px] font-semibold">{item.title}</p>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label={`${dict.common.remove} ${item.title}`}
                        className="text-muted hover:text-danger"
                      >
                        <Trash size={15} />
                      </button>
                    </div>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted">{item.modelLabel}</p>
                    <p className="text-[11.5px] text-muted">
                      {covLabel(item.coverage)} · {item.materialName}
                    </p>
                    {item.customText ? <p className="truncate text-[11.5px] text-muted">“{item.customText}”</p> : null}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex h-7 items-center rounded-full border border-ink/15">
                        <button type="button" onClick={() => setQuantity(item.key, item.quantity - 1)} aria-label="-" className="grid size-7 place-items-center">
                          <Minus size={12} />
                        </button>
                        <span className="min-w-6 text-center text-xs font-semibold">{item.quantity}</span>
                        <button type="button" onClick={() => setQuantity(item.key, item.quantity + 1)} aria-label="+" className="grid size-7 place-items-center">
                          <Plus size={12} />
                        </button>
                      </div>
                      <p className="text-[13px] font-bold">{formatDZD(item.unitPrice * item.quantity, locale)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-ink/10 bg-white/60 p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">{dict.common.subtotal}</span>
                <span className="text-lg font-bold">{formatDZD(subtotal, locale)}</span>
              </div>
              <p className="mt-1 text-[11.5px] text-muted">{dict.cart.shippingNote}</p>
              <Link
                href={`/${locale}/checkout`}
                onClick={closeCart}
                className="mt-3 flex h-12 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white transition-colors hover:bg-ink-2"
              >
                {dict.cart.checkout}
              </Link>
              <button
                type="button"
                onClick={closeCart}
                className="mt-2 flex h-10 w-full items-center justify-center rounded-full text-[13px] font-medium text-muted hover:text-ink"
              >
                {dict.cart.continueShopping}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
