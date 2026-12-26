import type { DesignImageRow } from "./design-images";
import type { Dictionary } from "./i18n";
import type { Locale } from "./i18n/config";
import { mediaUrl } from "./media-storage";

/**
 * Shape handed to the storefront gallery.
 * Declared here (not in the client component) so server pages can build it
 * without importing runtime code from a "use client" module.
 */
export type GalleryImage = {
  id: number;
  src: string;
  thumb: string;
  alt: string;
  label: string;
};

export function imageSrc(path: string | null | undefined): string {
  return mediaUrl(path);
}

/** Fallback copy when an image carries no per-language caption. */
function fallbackAlt(row: DesignImageRow, dict: Dictionary, locale: Locale): string {
  const kind = dict.product.kinds[row.kind] ?? row.kind;
  const angle = dict.product.angles[row.angle] ?? row.angle;
  const sep = locale === "ar" ? " · " : " · ";
  return `${kind}${sep}${angle}`;
}

/**
 * Order is already primary-first from the query; the label combines the angle
 * with the kind only when the angle alone would be ambiguous.
 */
export function buildGalleryImages(
  rows: DesignImageRow[],
  dict: Dictionary,
  locale: Locale,
): GalleryImage[] {
  return rows
    .filter((row) => row.is_active === 1)
    .map((row) => {
      const angleLabel = dict.product.angles[row.angle] ?? row.angle;
      const kindLabel = dict.product.kinds[row.kind] ?? row.kind;
      const localized = locale === "ar" ? row.alt_ar : locale === "fr" ? row.alt_fr : row.alt_en;
      const caption = localized || row.alt;
      return {
        id: row.id,
        src: imageSrc(row.path),
        thumb: imageSrc(row.thumb_path) || imageSrc(row.path),
        alt: caption || fallbackAlt(row, dict, locale),
        // Two artwork shots would both read "Illustration"; only disambiguate then.
        label: row.kind === "artwork" ? `${kindLabel} · ${angleLabel}` : angleLabel,
      };
    })
    .filter((img) => img.src !== "");
}
