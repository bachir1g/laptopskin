// Precision print engine.
//
// Rules:
// - All internal maths are done in millimetres. Pixels are converted with DPI.
// - Artwork dimensions, cut path, bleed, safe zone, tolerance and material are
//   kept as separate values - never merged into one number.
// - Dimensions always come from the device template. Nothing is estimated here.

export const PRINT_DPI = 300;
export const MM_PER_INCH = 25.4;

export type Unit = "mm" | "cm" | "in" | "px";

export function toMm(value: number, unit: Unit, dpi = PRINT_DPI): number {
  switch (unit) {
    case "mm":
      return value;
    case "cm":
      return value * 10;
    case "in":
      return value * MM_PER_INCH;
    case "px":
      return (value / dpi) * MM_PER_INCH;
  }
}

export function fromMm(mm: number, unit: Unit, dpi = PRINT_DPI): number {
  switch (unit) {
    case "mm":
      return mm;
    case "cm":
      return mm / 10;
    case "in":
      return mm / MM_PER_INCH;
    case "px":
      return (mm / MM_PER_INCH) * dpi;
  }
}

export function pxForMm(mm: number, dpi = PRINT_DPI): number {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

export function mmForPx(px: number, dpi = PRINT_DPI): number {
  return (px / dpi) * MM_PER_INCH;
}

export type TemplateCoverage = {
  coverage: string;
  is_available: number;
  artwork_width_mm: number | null;
  artwork_height_mm: number | null;
  bleed_mm: number;
  safe_margin_mm: number;
  tolerance_mm: number;
};

export type PrintSpec = {
  coverage: string;
  templateId: number;
  templateVersion: string;
  finishedWidthMm: number;
  finishedHeightMm: number;
  artworkWidthMm: number;
  artworkHeightMm: number;
  safeWidthMm: number;
  safeHeightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  toleranceMm: number;
  dpi: number;
  requiredPxWidth: number;
  requiredPxHeight: number;
  material: string;
  finish: string;
  verificationStatus: string;
  source: string | null;
};

export function buildPrintSpec(input: {
  templateId: number;
  templateVersion: string;
  templateStatus: string;
  templateSource: string | null;
  coverage: TemplateCoverage;
  materialName: string;
  finish: string;
}): PrintSpec | null {
  const { coverage } = input;
  if (!coverage.is_available) return null;
  if (coverage.artwork_width_mm == null || coverage.artwork_height_mm == null) return null;
  const w = coverage.artwork_width_mm;
  const h = coverage.artwork_height_mm;
  const bleed = coverage.bleed_mm ?? 0;
  const safe = coverage.safe_margin_mm ?? 0;
  const artW = w + bleed * 2;
  const artH = h + bleed * 2;
  return {
    coverage: coverage.coverage,
    templateId: input.templateId,
    templateVersion: input.templateVersion,
    finishedWidthMm: round(w),
    finishedHeightMm: round(h),
    artworkWidthMm: round(artW),
    artworkHeightMm: round(artH),
    safeWidthMm: round(Math.max(0, w - safe * 2)),
    safeHeightMm: round(Math.max(0, h - safe * 2)),
    bleedMm: bleed,
    safeMarginMm: safe,
    toleranceMm: coverage.tolerance_mm ?? 0.5,
    dpi: PRINT_DPI,
    requiredPxWidth: pxForMm(artW),
    requiredPxHeight: pxForMm(artH),
    material: input.materialName,
    finish: input.finish,
    verificationStatus: input.templateStatus,
    source: input.templateSource,
  };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

export function cutPathSvg(widthMm: number, heightMm: number): string {
  const w = widthMm.toFixed(2);
  const h = heightMm.toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><path d="M0 0 H${w} V${h} H0 Z" fill="none" stroke="#000000" stroke-width="0.25"/></svg>`;
}

export type ArtworkMeta = {
  kind: "png" | "jpeg" | "tiff" | "svg" | "pdf" | "webp" | "unknown";
  mime: string;
  widthPx: number | null;
  heightPx: number | null;
  hasAlpha: boolean;
  sizeBytes: number;
  intrinsicWidthMm?: number | null;
  intrinsicHeightMm?: number | null;
};

export type ArtworkValidation = {
  ok: boolean;
  errors: string[];
  warnings: string[];
  printWidthMm: number | null;
  printHeightMm: number | null;
  effectiveDpi: number | null;
};

export function validateArtwork(meta: ArtworkMeta, spec: PrintSpec): ArtworkValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  const allowed: ArtworkMeta["kind"][] = ["png", "jpeg", "svg", "pdf", "tiff"];
  if (!allowed.includes(meta.kind)) errors.push("unsupported_type");

  if (meta.sizeBytes > 15 * 1024 * 1024) errors.push("file_too_large");

  if (meta.kind === "png" && meta.hasAlpha) warnings.push("transparency_flatten");
  if (meta.kind === "svg") warnings.push("svg_preflight_required");
  if (meta.kind === "pdf") warnings.push("pdf_preflight_required");

  let printWidthMm: number | null = null;
  let printHeightMm: number | null = null;
  let effectiveDpi: number | null = null;

  if (meta.widthPx && meta.heightPx) {
    printWidthMm = mmForPx(meta.widthPx);
    printHeightMm = mmForPx(meta.heightPx);
    effectiveDpi = Math.round(meta.widthPx / (spec.artworkWidthMm / MM_PER_INCH));
    if (effectiveDpi < PRINT_DPI * 0.92) errors.push("resolution_too_low");

    const widthDelta = printWidthMm - spec.artworkWidthMm;
    const heightDelta = printHeightMm - spec.artworkHeightMm;
    if (widthDelta < -spec.toleranceMm || heightDelta < -spec.toleranceMm) {
      errors.push("artwork_too_small");
    } else if (widthDelta > spec.artworkWidthMm * 0.4 || heightDelta > spec.artworkHeightMm * 0.4) {
      warnings.push("artwork_much_larger");
    }

    const srcRatio = meta.widthPx / meta.heightPx;
    const targetRatio = spec.artworkWidthMm / spec.artworkHeightMm;
    if (Math.abs(srcRatio - targetRatio) / targetRatio > 0.02) warnings.push("aspect_ratio_mismatch");
  } else if (meta.kind === "svg" || meta.kind === "pdf") {
    if (meta.intrinsicWidthMm && meta.intrinsicHeightMm) {
      printWidthMm = meta.intrinsicWidthMm;
      printHeightMm = meta.intrinsicHeightMm;
      if (
        meta.intrinsicWidthMm + spec.toleranceMm < spec.artworkWidthMm ||
        meta.intrinsicHeightMm + spec.toleranceMm < spec.artworkHeightMm
      ) {
        errors.push("artwork_too_small");
      }
    } else {
      warnings.push("dimensions_unknown");
    }
  } else {
    errors.push("dimensions_unknown");
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    printWidthMm: printWidthMm != null ? round(printWidthMm) : null,
    printHeightMm: printHeightMm != null ? round(printHeightMm) : null,
    effectiveDpi,
  };
}

export const COVERAGE_LABELS: Record<string, { fr: string; ar: string; en: string }> = {
  top_lid: { fr: "Capot supérieur", ar: "الغطاء العلوي", en: "Top lid" },
  palm_rest: { fr: "Repose-poignets", ar: "مسند اليد", en: "Palm rest" },
  trackpad: { fr: "Touchpad", ar: "لوحة اللمس", en: "Trackpad" },
  keyboard_deck: { fr: "Entourage clavier", ar: "حول لوحة المفاتيح", en: "Keyboard deck" },
  bottom_cover: { fr: "Coque inférieure", ar: "الغطاء السفلي", en: "Bottom cover" },
  full: { fr: "Skin complet", ar: "كسوة كاملة", en: "Full skin" },
};

export const COVERAGE_ORDER = ["top_lid", "palm_rest", "trackpad", "keyboard_deck", "bottom_cover", "full"];
