import path from "node:path";
import crypto from "node:crypto";
import sharp, { type Metadata } from "sharp";
import { all, get, run, tx } from "./db";
import { deleteMedia, mediaUrl, putMedia } from "./media-storage";

export const IMAGE_KINDS = ["artwork", "mockup", "detail", "lifestyle"] as const;
export type ImageKind = (typeof IMAGE_KINDS)[number];

export const IMAGE_ANGLES = [
  "flat",
  "lid_back",
  "three_quarter",
  "front",
  "top",
  "inner_deck",
  "side",
  "closeup",
] as const;
export type ImageAngle = (typeof IMAGE_ANGLES)[number];

const FULL_MAX_EDGE = 1800;
const THUMB_MAX_EDGE = 640;
const FULL_QUALITY = 82;
const THUMB_QUALITY = 72;

/** Minimum accepted source dimensions per role. Artwork is what goes to print. */
const MIN_SOURCE: Record<ImageKind, { w: number; h: number }> = {
  artwork: { w: 1600, h: 1000 },
  mockup: { w: 640, h: 440 },
  detail: { w: 640, h: 440 },
  lifestyle: { w: 640, h: 440 },
};

/** Longest edge below this cannot hold 300 DPI on a laptop lid. */
const PRINT_SAFE_EDGE = 2400;

export const ACCEPTED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024;

export type PrintReadiness = "ok" | "warning" | "reject";

export type DesignImageRow = {
  id: number;
  design_id: number;
  kind: ImageKind;
  angle: ImageAngle;
  path: string;
  thumb_path: string | null;
  width: number | null;
  height: number | null;
  bytes: number | null;
  alt: string | null;
  alt_ar: string | null;
  alt_fr: string | null;
  alt_en: string | null;
  sort: number;
  is_primary: number;
  is_active: number;
  created_at: string;
};

/** Storage-relative paths accepted by GET /api/files. */
export const DESIGN_IMAGE_PATH_RE = /^designs\/[a-z0-9-]{1,80}\/[A-Za-z0-9._-]+$/;

export function isDesignImagePath(value: string): boolean {
  return DESIGN_IMAGE_PATH_RE.test(value);
}

export function designsDir(): string {
  return path.join(process.env.DATA_DIR || path.join(process.cwd(), "storage"), "designs");
}

export type ProcessedVariants = {
  full: Buffer;
  thumb: Buffer;
  width: number;
  height: number;
  bytes: number;
};

export type ProcessFailure = "too_large" | "unsupported_type" | "too_small" | "encode_failed";

export type ProcessOutcome =
  | { ok: true; variants: ProcessedVariants; readiness: PrintReadiness; notice?: string }
  | { ok: false; error: ProcessFailure };

/**
 * Judge whether a source file can carry a printed skin.
 * Artwork is judged against print resolution; presentation shots only need to
 * be usable on screen. This never blocks a save — the caller surfaces a notice.
 */
export function assessPrintReadiness(
  kind: ImageKind,
  width: number,
  height: number,
): { readiness: PrintReadiness; notice?: string } {
  if (kind !== "artwork") return { readiness: "ok" };

  const longest = Math.max(width, height);
  if (longest < 1200) {
    return {
      readiness: "reject",
      notice: `Artwork is ${width}×${height}px — too low to print. At least ${PRINT_SAFE_EDGE}px on the longest edge is required (300 DPI).`,
    };
  }
  if (longest < PRINT_SAFE_EDGE) {
    return {
      readiness: "warning",
      notice: `Artwork is ${width}×${height}px. Printing stays possible, but ${PRINT_SAFE_EDGE}px on the longest edge is recommended for a crisp result at 300 DPI.`,
    };
  }
  return { readiness: "ok" };
}

/**
 * Normalise a source file into the stored variants. Nothing touches disk here,
 * so a rejected upload never leaves a partial asset behind.
 */
export async function processDesignImage(source: Buffer, kind: ImageKind): Promise<ProcessOutcome> {
  let meta: Metadata;
  try {
    meta = await sharp(source, { failOn: "none" }).metadata();
  } catch {
    return { ok: false, error: "unsupported_type" };
  }

  const format = meta.format;
  if (!format || !["jpeg", "png", "webp"].includes(format)) {
    return { ok: false, error: "unsupported_type" };
  }

  const sourceW = meta.width ?? 0;
  const sourceH = meta.height ?? 0;
  if (!sourceW || !sourceH) return { ok: false, error: "unsupported_type" };

  const min = MIN_SOURCE[kind];
  if (sourceW < min.w && sourceH < min.h) return { ok: false, error: "too_small" };

  const { readiness, notice } = assessPrintReadiness(kind, sourceW, sourceH);

  try {
    const full = await sharp(source, { failOn: "none" })
      .rotate()
      .resize({ width: FULL_MAX_EDGE, height: FULL_MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: FULL_QUALITY, effort: 4 })
      .toBuffer({ resolveWithObject: true });

    const thumb = await sharp(source, { failOn: "none" })
      .rotate()
      .resize({ width: THUMB_MAX_EDGE, height: THUMB_MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: THUMB_QUALITY, effort: 4 })
      .toBuffer({ resolveWithObject: true });

    return {
      ok: true,
      readiness,
      notice,
      variants: {
        full: full.data,
        thumb: thumb.data,
        width: full.info.width,
        height: full.info.height,
        bytes: full.data.length,
      },
    };
  } catch {
    return { ok: false, error: "encode_failed" };
  }
}

/** `designs/<slug>/<kind>-<angle>-<rand>.webp` — relative to the media root. */
function buildPaths(slug: string, kind: ImageKind, angle: ImageAngle) {
  const dir = slugSegment(slug);
  const name = `${kind}-${angle}-${crypto.randomBytes(4).toString("hex")}`;
  return {
    rel: `designs/${dir}/${name}.webp`,
    thumbRel: `designs/${dir}/${name}.thumb.webp`,
  };
}

function slugSegment(slug: string): string {
  const clean = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return clean.slice(0, 80) || "design";
}

export type AddImageInput = {
  designId: number;
  slug: string;
  kind: ImageKind;
  angle: ImageAngle;
  source: Buffer;
  alt?: string;
  altAr?: string;
  altFr?: string;
  altEn?: string;
  makePrimary?: boolean;
};

export type AddImageOutcome =
  | { ok: true; imageId: number; readiness: PrintReadiness; notice?: string }
  | { ok: false; error: ProcessFailure };

/**
 * Validate, encode, persist and register one image for a design.
 * The row and the objects are committed together: a failed upload rolls
 * back, a failed insert cleans up the objects it just created.
 */
export async function addDesignImage(input: AddImageInput): Promise<AddImageOutcome> {
  const processed = await processDesignImage(input.source, input.kind);
  if (!processed.ok) return processed;

  const paths = buildPaths(input.slug, input.kind, input.angle);

  try {
    await putMedia(paths.rel, processed.variants.full);
    await putMedia(paths.thumbRel, processed.variants.thumb);
  } catch {
    await deleteMedia(paths.rel);
    await deleteMedia(paths.thumbRel);
    return { ok: false, error: "encode_failed" };
  }

  try {
    let imageId = 0;
    await tx(async (tx) => {
      const primary =
        input.makePrimary === true ||
        (await tx.get<{ c: number }>(
          "SELECT COUNT(*) AS c FROM design_images WHERE design_id = ? AND is_active = 1",
          input.designId,
        ))?.c === 0;

      if (primary) await tx.run("UPDATE design_images SET is_primary = 0 WHERE design_id = ?", input.designId);

      const nextSort =
        ((await tx.get<{ s: number | null }>(
          "SELECT MAX(sort) AS s FROM design_images WHERE design_id = ?",
          input.designId,
        ))?.s ?? -1) + 1;

      const res = await tx.get<{ id: number }>(
        `INSERT INTO design_images
           (design_id, kind, angle, path, thumb_path, width, height, bytes, alt, alt_ar, alt_fr, alt_en, sort, is_primary)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING id`,
        input.designId,
        input.kind,
        input.angle,
        paths.rel,
        paths.thumbRel,
        processed.variants.width,
        processed.variants.height,
        processed.variants.bytes,
        input.alt ?? null,
        input.altAr ?? null,
        input.altFr ?? null,
        input.altEn ?? null,
        nextSort,
        primary ? 1 : 0,
      );
      imageId = Number(res?.id ?? 0);
    });
    return { ok: true, imageId, readiness: processed.readiness, notice: processed.notice };
  } catch {
    await deleteMedia(paths.rel);
    await deleteMedia(paths.thumbRel);
    return { ok: false, error: "encode_failed" };
  }
}

export async function getDesignImages(designId: number): Promise<DesignImageRow[]> {
  return all<DesignImageRow>(
    `SELECT * FROM design_images WHERE design_id = ? AND is_active = 1 ORDER BY is_primary DESC, sort ASC, id ASC`,
    designId,
  );
}

export async function getDesignImage(id: number): Promise<DesignImageRow | undefined> {
  return get<DesignImageRow>("SELECT * FROM design_images WHERE id = ?", id);
}

/** Primary image first, then the rest — used by product cards and galleries. */
export async function getDesignImagesForSlugs(slugs: string[]): Promise<Map<string, DesignImageRow[]>> {
  const out = new Map<string, DesignImageRow[]>();
  if (slugs.length === 0) return out;

  const unique = [...new Set(slugs)];
  const rows = await all<DesignImageRow & { slug: string }>(
    `SELECT di.*, d.slug AS slug
       FROM design_images di
       JOIN designs d ON d.id = di.design_id
      WHERE d.slug IN (${unique.map(() => "?").join(",")}) AND di.is_active = 1
      ORDER BY di.is_primary DESC, di.sort ASC, di.id ASC`,
    ...unique,
  );

  for (const row of rows) {
    const list = out.get(row.slug) ?? [];
    list.push(row);
    out.set(row.slug, list);
  }
  return out;
}

/** First image per slug (queries return primary-first) — for product cards. */
export async function getPrimaryImageMap(
  slugs: string[],
): Promise<Map<string, { src: string; alt: string }>> {
  const out = new Map<string, { src: string; alt: string }>();
  for (const [slug, rows] of await getDesignImagesForSlugs(slugs)) {
    const first = rows[0];
    if (!first) continue;
    out.set(slug, {
      src: mediaUrl(first.path),
      alt: first.alt ?? first.alt_fr ?? first.alt_en ?? first.alt_ar ?? "",
    });
  }
  return out;
}

export async function deleteDesignImage(id: number): Promise<boolean> {
  const row = await getDesignImage(id);
  if (!row) return false;

  await run("DELETE FROM design_images WHERE id = ?", id);

  const remaining = await getDesignImages(row.design_id);
  if (row.is_primary && remaining.length > 0) {
    await run("UPDATE design_images SET is_primary = 1 WHERE id = ?", remaining[0].id);
  }

  await deleteMedia(isDesignImagePath(row.path) ? row.path : null);
  await deleteMedia(row.thumb_path && isDesignImagePath(row.thumb_path) ? row.thumb_path : null);
  return true;
}

export async function setPrimaryDesignImage(id: number): Promise<boolean> {
  const row = await getDesignImage(id);
  if (!row || !row.is_active) return false;
  await tx(async (tx) => {
    await tx.run("UPDATE design_images SET is_primary = 0 WHERE design_id = ?", row.design_id);
    await tx.run("UPDATE design_images SET is_primary = 1 WHERE id = ?", id);
  });
  return true;
}

export type ImagePatch = {
  kind?: ImageKind;
  angle?: ImageAngle;
  alt?: string | null;
  altAr?: string | null;
  altFr?: string | null;
  altEn?: string | null;
  sort?: number;
};

export async function updateDesignImage(id: number, patch: ImagePatch): Promise<boolean> {
  const row = await getDesignImage(id);
  if (!row) return false;

  const sets: string[] = [];
  const params: (string | number | null)[] = [];

  if (patch.kind !== undefined) {
    sets.push("kind = ?");
    params.push(patch.kind);
  }
  if (patch.angle !== undefined) {
    sets.push("angle = ?");
    params.push(patch.angle);
  }
  if (patch.alt !== undefined) {
    sets.push("alt = ?");
    params.push(patch.alt || null);
  }
  if (patch.altAr !== undefined) {
    sets.push("alt_ar = ?");
    params.push(patch.altAr || null);
  }
  if (patch.altFr !== undefined) {
    sets.push("alt_fr = ?");
    params.push(patch.altFr || null);
  }
  if (patch.altEn !== undefined) {
    sets.push("alt_en = ?");
    params.push(patch.altEn || null);
  }
  if (patch.sort !== undefined && Number.isFinite(patch.sort)) {
    sets.push("sort = ?");
    params.push(Math.max(0, Math.round(patch.sort)));
  }

  if (sets.length === 0) return true;
  await run(`UPDATE design_images SET ${sets.join(", ")} WHERE id = ?`, ...params, id);
  return true;
}

/** Move a gallery image one step earlier/later among its siblings. */
export async function moveDesignImage(id: number, direction: "up" | "down"): Promise<boolean> {
  const row = await getDesignImage(id);
  if (!row) return false;

  const siblings = await all<DesignImageRow>(
    `SELECT * FROM design_images WHERE design_id = ? AND is_active = 1 ORDER BY sort ASC, id ASC`,
    row.design_id,
  );
  const index = siblings.findIndex((s) => s.id === id);
  if (index < 0) return false;

  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= siblings.length) return false;

  await tx(async (tx) => {
    await tx.run("UPDATE design_images SET sort = ? WHERE id = ?", target, siblings[index].id);
    await tx.run("UPDATE design_images SET sort = ? WHERE id = ?", index, siblings[target].id);
  });
  return true;
}
