export type Locale = "ar" | "fr" | "en";
export const LOCALES: Locale[] = ["ar", "fr", "en"];
export const DEFAULT_LOCALE: Locale = "ar";

export function isLocale(value: string): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function isRtl(locale: Locale): boolean {
  return locale === "ar";
}

export const LOCALE_LABELS: Record<Locale, string> = {
  ar: "العربية",
  fr: "Français",
  en: "English",
};

export const CATEGORY_KEYS = [
  "minimal",
  "geometric",
  "abstract",
  "nature",
  "automotive",
  "gaming",
  "tech",
  "space",
  "anime",
  "artistic",
  "custom",
] as const;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export const ORDER_STATUSES = [
  "received",
  "awaiting_confirmation",
  "confirmed",
  "compatibility_check",
  "artwork_prep",
  "production",
  "quality_control",
  "ready_to_ship",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ["cod", "baridimob", "ccp", "cib", "edahabia"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ["unpaid", "awaiting_verification", "paid", "rejected", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
