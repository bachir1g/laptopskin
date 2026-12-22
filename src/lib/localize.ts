import type { Dictionary } from "./i18n";
import type { Locale } from "./i18n/config";

export function localTitle(
  item: { titleFr: string; titleAr: string; titleEn: string },
  locale: Locale,
): string {
  return locale === "ar" ? item.titleAr : locale === "en" ? item.titleEn : item.titleFr;
}

export function categoryLabel(dict: Dictionary, key: string): string {
  return (dict.categories as Record<string, string>)[key] ?? key;
}

export function materialName(
  m: { nameFr: string; nameAr: string; nameEn: string },
  locale: Locale,
): string {
  return locale === "ar" ? m.nameAr : locale === "en" ? m.nameEn : m.nameFr;
}

export function materialDescription(
  m: { descriptionFr: string | null; descriptionAr: string | null; descriptionEn: string | null },
  locale: Locale,
): string {
  return (locale === "ar" ? m.descriptionAr : locale === "en" ? m.descriptionEn : m.descriptionFr) ?? "";
}
