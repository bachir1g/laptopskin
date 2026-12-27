"use server";

import { redirect } from "next/navigation";
import { get, run } from "@/lib/db";
import { requireAdmin, audit } from "@/lib/admin";
import {
  ACCEPTED_MIME,
  IMAGE_ANGLES,
  IMAGE_KINDS,
  MAX_SOURCE_BYTES,
  addDesignImage,
  deleteDesignImage,
  moveDesignImage,
  setPrimaryDesignImage,
  updateDesignImage,
  type ImageAngle,
  type ImageKind,
} from "@/lib/design-images";

const MAX_FILES_PER_REQUEST = 12;

function str(fd: FormData, key: string, max = 500): string {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

function num(fd: FormData, key: string): number | null {
  const v = String(fd.get(key) ?? "").trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function asKind(value: string): ImageKind | null {
  return (IMAGE_KINDS as readonly string[]).includes(value) ? (value as ImageKind) : null;
}

function asAngle(value: string): ImageAngle | null {
  return (IMAGE_ANGLES as readonly string[]).includes(value) ? (value as ImageAngle) : null;
}

function back(designId: number, error?: string, extra?: Record<string, string | number>): never {
  const params = new URLSearchParams({ id: String(designId) });
  if (error) params.set("error", error);
  for (const [k, v] of Object.entries(extra ?? {})) params.set(k, String(v));
  redirect(`/admin/designs/${designId}?${params.toString()}`);
}

async function designRow(designId: number) {
  return get<{ id: number; slug: string; is_active: number }>(
    "SELECT id, slug, is_active FROM designs WHERE id = ?",
    designId,
  );
}

/**
 * Accept a batch of gallery images for one design.
 * Files, kind and angle are shared across the batch; each file becomes its own row.
 */
export async function uploadDesignImagesAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const designId = Number(formData.get("designId"));
  const design = await designRow(designId);
  if (!design) redirect("/admin/designs?error=notfound");

  const kind = asKind(str(formData, "kind", 20)) ?? "mockup";
  const angle = asAngle(str(formData, "angle", 20)) ?? "three_quarter";
  const alt = str(formData, "alt", 160);
  const makePrimary = formData.get("primary") === "on";

  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) back(designId, "files");
  if (files.length > MAX_FILES_PER_REQUEST) back(designId, "too_many_files");

  const errors = new Set<string>();
  let stored = 0;
  let notice: string | undefined;

  for (const file of files) {
    if (file.size > MAX_SOURCE_BYTES) {
      errors.add("file_too_large");
      continue;
    }
    if (!ACCEPTED_MIME.has(file.type)) {
      errors.add("type");
      continue;
    }

    const source = Buffer.from(await file.arrayBuffer());
    const outcome = await addDesignImage({
      designId,
      slug: design.slug,
      kind,
      angle,
      source,
      alt: alt || undefined,
      makePrimary: makePrimary && stored === 0,
    });

    if (!outcome.ok) {
      errors.add(outcome.error);
      continue;
    }
    stored += 1;
    if (outcome.notice && !notice) notice = outcome.notice;
    if (outcome.readiness === "reject") errors.add("print_reject");
    else if (outcome.readiness === "warning") errors.add("print_warning");
  }

  if (stored === 0) {
    back(designId, [...errors][0] ?? "files");
  }

  await audit(
    user,
    "design.images.upload",
    "design",
    design.slug,
    `${stored} image(s) · ${kind}/${angle}${notice ? ` · ${notice}` : ""}`,
  );

  const params = new URLSearchParams({ id: String(designId), saved: String(stored) });
  if (notice) params.set("notice", "print_warning");
  if (errors.has("print_reject")) params.set("notice", "print_reject");
  redirect(`/admin/designs/${designId}?${params.toString()}`);
}

export async function updateDesignImageAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const imageId = Number(formData.get("imageId"));
  const designId = Number(formData.get("designId"));
  const design = await designRow(designId);
  if (!design) redirect("/admin/designs?error=notfound");

  const patch: Parameters<typeof updateDesignImage>[1] = {};
  const kind = asKind(str(formData, "kind", 20));
  const angle = asAngle(str(formData, "angle", 20));
  if (kind) patch.kind = kind;
  if (angle) patch.angle = angle;
  patch.alt = str(formData, "alt", 160);
  patch.altAr = str(formData, "altAr", 160);
  patch.altFr = str(formData, "altFr", 160);
  patch.altEn = str(formData, "altEn", 160);
  const sort = num(formData, "sort");
  if (sort != null) patch.sort = sort;

  if (!(await updateDesignImage(imageId, patch))) back(designId, "notfound");
  await audit(user, "design.image.update", "design", design.slug, `image #${imageId}`);
  back(designId, undefined, { saved_image: imageId });
}

export async function deleteDesignImageAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const imageId = Number(formData.get("imageId"));
  const designId = Number(formData.get("designId"));
  const design = await designRow(designId);
  if (!design) redirect("/admin/designs?error=notfound");

  if (!(await deleteDesignImage(imageId))) back(designId, "notfound");
  await audit(user, "design.image.delete", "design", design.slug, `image #${imageId}`);
  back(designId, undefined, { deleted_image: imageId });
}

export async function setPrimaryDesignImageAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const imageId = Number(formData.get("imageId"));
  const designId = Number(formData.get("designId"));
  const design = await designRow(designId);
  if (!design) redirect("/admin/designs?error=notfound");

  if (!(await setPrimaryDesignImage(imageId))) back(designId, "notfound");
  await audit(user, "design.image.primary", "design", design.slug, `image #${imageId}`);
  back(designId, undefined, { saved_image: imageId });
}

export async function moveDesignImageAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const imageId = Number(formData.get("imageId"));
  const designId = Number(formData.get("designId"));
  const direction = str(formData, "direction", 4) === "up" ? "up" : "down";
  const design = await designRow(designId);
  if (!design) redirect("/admin/designs?error=notfound");

  if (!(await moveDesignImage(imageId, direction))) back(designId);
  await audit(user, "design.image.move", "design", design.slug, `image #${imageId} ${direction}`);
  back(designId, undefined, { saved_image: imageId });
}

/**
 * Edit the metadata that used to be write-once at import time:
 * titles, category, copy, pricing and visibility.
 */
export async function saveDesignDetailsAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const designId = Number(formData.get("designId"));
  const design = await designRow(designId);
  if (!design) redirect("/admin/designs?error=notfound");

  const titleFr = str(formData, "titleFr", 80);
  const titleAr = str(formData, "titleAr", 80);
  const titleEn = str(formData, "titleEn", 80);
  const category = str(formData, "category", 30);
  if (!titleFr || !titleAr || !titleEn || !category) back(designId, "fields");

  const basePrice = num(formData, "basePrice");
  const compareAt = num(formData, "compareAt");
  if (basePrice == null || basePrice < 0) back(designId, "price");
  if (compareAt != null && compareAt <= basePrice) back(designId, "compare");

  const productId = (await get<{ id: number }>(
    "SELECT id FROM products WHERE design_id = ?",
    designId,
  ))?.id;
  if (!productId) back(designId, "notfound");

  await run(
    `UPDATE designs
        SET title_fr = ?, title_ar = ?, title_en = ?, category = ?,
            description_fr = ?, description_ar = ?, description_en = ?,
            artist = ?, license_note = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
    titleFr,
    titleAr,
    titleEn,
    category,
    str(formData, "descriptionFr", 2000) || null,
    str(formData, "descriptionAr", 2000) || null,
    str(formData, "descriptionEn", 2000) || null,
    str(formData, "artist", 120) || null,
    str(formData, "licenseNote", 500) || null,
    designId,
  );

  await run(
    `UPDATE products
        SET base_price = ?, compare_at_price = ?, badge = ?, is_featured = ?, is_active = ?
      WHERE id = ?`,
    Math.round(basePrice),
    compareAt != null ? Math.round(compareAt) : null,
    str(formData, "badge", 30) || null,
    formData.get("featured") ? 1 : 0,
    formData.get("active") ? 1 : 0,
    productId,
  );
  await run(
    "UPDATE designs SET is_active = ? WHERE id = ?",
    formData.get("active") ? 1 : 0,
    designId,
  );

  await audit(user, "design.save", "design", design.slug, `${category} · ${basePrice}`);
  back(designId, undefined, { saved: "1" });
}
