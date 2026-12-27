import crypto from "node:crypto";
import path from "node:path";
import sharp, { type Metadata } from "sharp";
import { all, get, run, tx } from "./db";
import { deleteMedia, mediaUrl, putMedia } from "./media-storage";

/**
 * Photos of a physical laptop model (not the skin artwork).
 * Same encode pipeline as design gallery images: one full-size WebP and one
 * thumbnail, stored under `models/<slug>/…` in the media store.
 */

export const MODEL_IMAGE_KINDS = ["photo", "detail", "lifestyle"] as const;
export type ModelImageKind = (typeof MODEL_IMAGE_KINDS)[number];

export const MODEL_IMAGE_ANGLES = [
  "flat",
  "lid_back",
  "three_quarter",
  "front",
  "top",
  "inner_deck",
  "side",
  "closeup",
] as const;
export type ModelImageAngle = (typeof MODEL_IMAGE_ANGLES)[number];

const FULL_MAX_EDGE = 1800;
const THUMB_MAX_EDGE = 640;
const FULL_QUALITY = 82;
const THUMB_QUALITY = 72;

const MIN_SOURCE = { w: 700, h: 500 };

export const ACCEPTED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024;

export type ModelImageRow = {
  id: number;
  model_id: number;
  kind: ModelImageKind;
  angle: ModelImageAngle;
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
export const MODEL_IMAGE_PATH_RE = /^models\/[a-z0-9-]{1,80}\/[A-Za-z0-9._-]+$/;

export function isModelImagePath(value: string): boolean {
  return MODEL_IMAGE_PATH_RE.test(value);
}

export function modelsDir(): string {
  return path.join(process.env.DATA_DIR || path.join(process.cwd(), "storage"), "models");
}

export type ProcessOutcome =
  | { ok: true; variants: { full: Buffer; thumb: Buffer; width: number; height: number; bytes: number } }
  | { ok: false; error: "too_large" | "unsupported_type" | "too_small" | "encode_failed" };

export async function processModelImage(source: Buffer): Promise<ProcessOutcome> {
  let meta: Metadata;
  try {
    meta = await sharp(source, { failOn: "none" }).metadata();
  } catch {
    return { ok: false, error: "unsupported_type" };
  }
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) {
    return { ok: false, error: "unsupported_type" };
  }
  const sourceW = meta.width ?? 0;
  const sourceH = meta.height ?? 0;
  if (!sourceW || !sourceH) return { ok: false, error: "unsupported_type" };
  if (sourceW < MIN_SOURCE.w && sourceH < MIN_SOURCE.h) return { ok: false, error: "too_small" };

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

function slugSegment(slug: string): string {
  const clean = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return clean.slice(0, 80) || "model";
}

function buildPaths(slug: string, kind: ModelImageKind, angle: ModelImageAngle) {
  const dir = slugSegment(slug);
  const name = `${kind}-${angle}-${crypto.randomBytes(4).toString("hex")}`;
  return {
    rel: `models/${dir}/${name}.webp`,
    thumbRel: `models/${dir}/${name}.thumb.webp`,
  };
}

export type AddModelImageInput = {
  modelId: number;
  slug: string;
  kind: ModelImageKind;
  angle: ModelImageAngle;
  source: Buffer;
  alt?: string;
  makePrimary?: boolean;
};

export async function addModelImage(
  input: AddModelImageInput,
): Promise<{ ok: true; imageId: number } | { ok: false; error: string }> {
  const processed = await processModelImage(input.source);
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
          "SELECT COUNT(*) AS c FROM model_images WHERE model_id = ? AND is_active = 1",
          input.modelId,
        ))?.c === 0;

      if (primary) await tx.run("UPDATE model_images SET is_primary = 0 WHERE model_id = ?", input.modelId);

      const nextSort =
        ((await tx.get<{ s: number | null }>(
          "SELECT MAX(sort) AS s FROM model_images WHERE model_id = ?",
          input.modelId,
        ))?.s ?? -1) + 1;

      const res = await tx.get<{ id: number }>(
        `INSERT INTO model_images
           (model_id, kind, angle, path, thumb_path, width, height, bytes, alt, sort, is_primary)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING id`,
        input.modelId,
        input.kind,
        input.angle,
        paths.rel,
        paths.thumbRel,
        processed.variants.width,
        processed.variants.height,
        processed.variants.bytes,
        input.alt ?? null,
        nextSort,
        primary ? 1 : 0,
      );
      imageId = Number(res?.id ?? 0);
    });
    return { ok: true, imageId };
  } catch {
    await deleteMedia(paths.rel);
    await deleteMedia(paths.thumbRel);
    return { ok: false, error: "encode_failed" };
  }
}

export async function getModelImage(id: number): Promise<ModelImageRow | undefined> {
  return get<ModelImageRow>("SELECT * FROM model_images WHERE id = ?", id);
}

export async function getModelImages(modelId: number): Promise<ModelImageRow[]> {
  return all<ModelImageRow>(
    `SELECT * FROM model_images WHERE model_id = ? AND is_active = 1 ORDER BY is_primary DESC, sort ASC, id ASC`,
    modelId,
  );
}

/** Up to `limit` images per model (primary first) — used by product page galleries. */
export async function getModelGalleryMap(
  modelIds: number[],
  limit = 6,
): Promise<Map<number, { src: string; thumb: string; alt: string }[]>> {
  const out = new Map<number, { src: string; thumb: string; alt: string }[]>();
  if (modelIds.length === 0) return out;
  const unique = [...new Set(modelIds)];
  const rows = await all<ModelImageRow>(
    `SELECT * FROM model_images
      WHERE model_id IN (${unique.map(() => "?").join(",")}) AND is_active = 1
      ORDER BY model_id, is_primary DESC, sort ASC, id ASC`,
    ...unique,
  );
  for (const row of rows) {
    const list = out.get(row.model_id) ?? [];
    if (list.length >= limit) continue;
    list.push({
      src: mediaUrl(row.path),
      thumb: mediaUrl(row.thumb_path) || mediaUrl(row.path),
      alt: row.alt ?? row.alt_fr ?? row.alt_en ?? row.alt_ar ?? "",
    });
    out.set(row.model_id, list);
  }
  return out;
}

/** Primary image per model id — used by finder/product previews. */
export async function getPrimaryModelImageMap(modelIds: number[]): Promise<Map<number, { src: string; thumb: string; alt: string }>> {
  const out = new Map<number, { src: string; thumb: string; alt: string }>();
  if (modelIds.length === 0) return out;
  const unique = [...new Set(modelIds)];
  const rows = await all<ModelImageRow>(
    `SELECT * FROM model_images
      WHERE model_id IN (${unique.map(() => "?").join(",")}) AND is_active = 1
      ORDER BY is_primary DESC, sort ASC, id ASC`,
    ...unique,
  );
  for (const row of rows) {
    if (out.has(row.model_id)) continue;
    out.set(row.model_id, {
      src: mediaUrl(row.path),
      thumb: mediaUrl(row.thumb_path) || mediaUrl(row.path),
      alt: row.alt ?? row.alt_fr ?? row.alt_en ?? row.alt_ar ?? "",
    });
  }
  return out;
}

export async function deleteModelImage(id: number): Promise<boolean> {
  const row = await getModelImage(id);
  if (!row) return false;

  await run("DELETE FROM model_images WHERE id = ?", id);

  const remaining = await getModelImages(row.model_id);
  if (row.is_primary && remaining.length > 0) {
    await run("UPDATE model_images SET is_primary = 1 WHERE id = ?", remaining[0].id);
  }

  await deleteMedia(isModelImagePath(row.path) ? row.path : null);
  await deleteMedia(row.thumb_path && isModelImagePath(row.thumb_path) ? row.thumb_path : null);
  return true;
}

export async function setPrimaryModelImage(id: number): Promise<boolean> {
  const row = await getModelImage(id);
  if (!row || !row.is_active) return false;
  await tx(async (tx) => {
    await tx.run("UPDATE model_images SET is_primary = 0 WHERE model_id = ?", row.model_id);
    await tx.run("UPDATE model_images SET is_primary = 1 WHERE id = ?", id);
  });
  return true;
}

export async function moveModelImage(id: number, direction: "up" | "down"): Promise<boolean> {
  const row = await getModelImage(id);
  if (!row) return false;
  const siblings = await all<ModelImageRow>(
    `SELECT * FROM model_images WHERE model_id = ? AND is_active = 1 ORDER BY sort ASC, id ASC`,
    row.model_id,
  );
  const index = siblings.findIndex((s) => s.id === id);
  if (index < 0) return false;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= siblings.length) return false;
  await tx(async (tx) => {
    await tx.run("UPDATE model_images SET sort = ? WHERE id = ?", target, siblings[index].id);
    await tx.run("UPDATE model_images SET sort = ? WHERE id = ?", index, siblings[target].id);
  });
  return true;
}

export type ModelImagePatch = {
  kind?: ModelImageKind;
  angle?: ModelImageAngle;
  alt?: string | null;
  sort?: number;
};

export async function updateModelImage(id: number, patch: ModelImagePatch): Promise<boolean> {
  const row = await getModelImage(id);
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
  if (patch.sort !== undefined && Number.isFinite(patch.sort)) {
    sets.push("sort = ?");
    params.push(Math.max(0, Math.round(patch.sort)));
  }
  if (sets.length === 0) return true;
  await run(`UPDATE model_images SET ${sets.join(", ")} WHERE id = ?`, ...params, id);
  return true;
}
