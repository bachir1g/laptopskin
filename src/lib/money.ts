export function formatDZD(amount: number, locale: string): string {
  const intl = locale === "ar" ? "ar-DZ" : locale === "en" ? "en-US" : "fr-DZ";
  const n = new Intl.NumberFormat(intl, { maximumFractionDigits: 0 }).format(amount);
  const label = locale === "ar" ? "دج" : locale === "en" ? "DZD" : "DA";
  return `${n} ${label}`;
}

export function formatNumber(value: number, locale: string): string {
  const intl = locale === "ar" ? "ar-DZ" : locale === "en" ? "en-US" : "fr-DZ";
  return new Intl.NumberFormat(intl, { maximumFractionDigits: 1 }).format(value);
}

export function formatDate(iso: string, locale: string): string {
  const intl = locale === "ar" ? "ar-DZ" : locale === "en" ? "en-GB" : "fr-DZ";
  try {
    return new Intl.DateTimeFormat(intl, { day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));
  } catch {
    return iso;
  }
}
