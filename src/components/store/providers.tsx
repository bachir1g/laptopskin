"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CartItem } from "@/lib/cart-types";
import { MAX_QTY } from "@/lib/cart-types";

// ---------------------------------------------------------------- toasts

export type Toast = { id: number; message: string; tone: "default" | "success" | "error" };

type ToastCtx = { toasts: Toast[]; toast: (message: string, tone?: Toast["tone"]) => void };

const ToastContext = createContext<ToastCtx | null>(null);

export function useToast(): ToastCtx {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast outside provider");
  return ctx;
}

// ---------------------------------------------------------------- cart

type CartCtx = {
  items: CartItem[];
  count: number;
  subtotal: number;
  promo: string;
  ready: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: CartItem) => void;
  removeItem: (key: string) => void;
  setQuantity: (key: string, qty: number) => void;
  clear: () => void;
  setPromo: (code: string) => void;
};

const CartContext = createContext<CartCtx | null>(null);

export function useCart(): CartCtx {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart outside provider");
  return ctx;
}

// ---------------------------------------------------------------- wishlist

type WishlistCtx = {
  slugs: string[];
  has: (slug: string) => boolean;
  toggle: (slug: string) => boolean;
};

const WishlistContext = createContext<WishlistCtx | null>(null);

export function useWishlist(): WishlistCtx {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist outside provider");
  return ctx;
}

// ---------------------------------------------------------------- provider

const CART_KEY = "lamsa_cart_v1";
const PROMO_KEY = "lamsa_promo_v1";
const WISH_KEY = "lamsa_wishlist_v1";

export function StoreProviders({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(1);

  const toast = useCallback((message: string, tone: Toast["tone"] = "default") => {
    const id = toastId.current++;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3800);
  }, []);

  const [items, setItems] = useState<CartItem[]>([]);
  const [promo, setPromoState] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      if (rawCart) setItems(JSON.parse(rawCart) as CartItem[]);
      const rawPromo = localStorage.getItem(PROMO_KEY);
      if (rawPromo) setPromoState(rawPromo);
      const rawWish = localStorage.getItem(WISH_KEY);
      if (rawWish) setSlugs(JSON.parse(rawWish) as string[]);
    } catch {
      // corrupted storage: start fresh
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    localStorage.setItem(PROMO_KEY, promo);
    localStorage.setItem(WISH_KEY, JSON.stringify(slugs));
  }, [items, promo, slugs, ready]);

  const addItem = useCallback((item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find(
        (i) =>
          i.kind === item.kind &&
          i.productId === item.productId &&
          i.modelId === item.modelId &&
          i.coverage === item.coverage &&
          i.materialId === item.materialId &&
          (i.customText ?? "") === (item.customText ?? "") &&
          (i.artworkPath ?? "") === (item.artworkPath ?? ""),
      );
      if (existing) {
        return prev.map((i) =>
          i.key === existing.key ? { ...i, quantity: Math.min(MAX_QTY, i.quantity + item.quantity) } : i,
        );
      }
      return [...prev, item];
    });
    setIsOpen(true);
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const setQuantity = useCallback((key: string, qty: number) => {
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY, qty)) } : i)),
    );
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    setPromoState("");
  }, []);

  const setPromo = useCallback((code: string) => setPromoState(code.trim().toUpperCase()), []);

  const cartValue = useMemo<CartCtx>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.unitPrice * i.quantity, 0),
      promo,
      ready,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      removeItem,
      setQuantity,
      clear,
      setPromo,
    }),
    [items, promo, ready, isOpen, addItem, removeItem, setQuantity, clear, setPromo],
  );

  const wishValue = useMemo<WishlistCtx>(
    () => ({
      slugs,
      has: (slug: string) => slugs.includes(slug),
      toggle: (slug: string) => {
        let nowIn = false;
        setSlugs((prev) => {
          nowIn = !prev.includes(slug);
          return nowIn ? [...prev, slug] : prev.filter((s) => s !== slug);
        });
        return nowIn;
      },
    }),
    [slugs],
  );

  return (
    <ToastContext.Provider value={{ toasts, toast }}>
      <CartContext.Provider value={cartValue}>
        <WishlistContext.Provider value={wishValue}>
          {children}
          <ToastViewport toasts={toasts} />
        </WishlistContext.Provider>
      </CartContext.Provider>
    </ToastContext.Provider>
  );
}

function ToastViewport({ toasts }: { toasts: Toast[] }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex flex-col items-center gap-2 px-4 md:bottom-8">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`animate-fade-up pointer-events-auto rounded-full px-5 py-2.5 text-sm font-medium shadow-lg ${
            t.tone === "error"
              ? "bg-danger text-white"
              : t.tone === "success"
                ? "bg-ink text-white"
                : "bg-ink text-white"
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
