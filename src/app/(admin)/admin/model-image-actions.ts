"use server";

import { redirect } from "next/navigation";
import { get } from "@/lib/db";
import { requireAdmin, audit } from "@/lib/admin";
import {
  ACCEPTED_MIME,
  MODEL_IMAGE_ANGLES,
  MODEL_IMAGE_KINDS,
  MAX_SOURCE_BYTES,
  addModelImage,
  deleteModelImage,
  moveModelImage,
  setPrimaryModelImage,
  updateModelImage,
  type ModelImageAngle,
  type ModelImageKind,
} from "@/lib/model-images";

const MAX_FILES_PER_REQUEST = 12;

function str(fd: FormData, key: string, max = 500): string {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

function asKind(value: string): ModelImageKind | null {
  return (MODEL_IMAGE_KINDS as readonly string[]).includes(value) ? (value as ModelImageKind) : null;
}

function asAngle(value: string): ModelImageAngle | null {
  return (MODEL_IMAGE_ANGLES as readonly string[]).includes(value) ? (value as ModelImageAngle) : null;
}

function back(modelId: number, error?: string, extra?: Record<string, string | number>): never {
  const params = new URLSearchParams({ id: String(modelId) });
  if (error) params.set("error", error);
  for (const [k, v] of Object.entries(extra ?? {})) params.set(k, String(v));
  redirect(`/admin/catalog/${modelId}?${params.toString()}`);
}

async function modelRow(modelId: number) {
  return get<{ id: number; slug: string }>("SELECT id, slug FROM laptop_models WHERE id = ?", modelId);
}

export async function uploadModelImagesAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const modelId = Number(formData.get("modelId"));
  const model = await modelRow(modelId);
  if (!model) redirect("/admin/catalog?error=notfound");

  const kind = asKind(str(formData, "kind", 20)) ?? "photo";
  const angle = asAngle(str(formData, "angle", 20)) ?? "three_quarter";
  const alt = str(formData, "alt", 160);
  const makePrimary = formData.get("primary") === "on";

  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) back(modelId, "files");
  if (files.length > MAX_FILES_PER_REQUEST) back(modelId, "too_many_files");

  const errors = new Set<string>();
  let stored = 0;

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
    const outcome = await addModelImage({
      modelId,
      slug: model.slug,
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
  }

  if (stored === 0) back(modelId, [...errors][0] ?? "files");

  await audit(user, "model.images.upload", "model", model.slug, `${stored} image(s) · ${kind}/${angle}`);
  const params = new URLSearchParams({ id: String(modelId), saved: String(stored) });
  if (errors.size > 0) params.set("partial", [...errors][0] as string);
  redirect(`/admin/catalog/${modelId}?${params.toString()}`);
}

export async function deleteModelImageAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const imageId = Number(formData.get("imageId"));
  const modelId = Number(formData.get("modelId"));
  const model = await modelRow(modelId);
  if (!model) redirect("/admin/catalog?error=notfound");

  if (!(await deleteModelImage(imageId))) back(modelId, "notfound");
  await audit(user, "model.image.delete", "model", model.slug, `image #${imageId}`);
  back(modelId, undefined, { deleted_image: imageId });
}

export async function setPrimaryModelImageAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const imageId = Number(formData.get("imageId"));
  const modelId = Number(formData.get("modelId"));
  const model = await modelRow(modelId);
  if (!model) redirect("/admin/catalog?error=notfound");

  if (!(await setPrimaryModelImage(imageId))) back(modelId, "notfound");
  await audit(user, "model.image.primary", "model", model.slug, `image #${imageId}`);
  back(modelId, undefined, { saved_image: imageId });
}

export async function moveModelImageAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const imageId = Number(formData.get("imageId"));
  const modelId = Number(formData.get("modelId"));
  const direction = str(formData, "direction", 4) === "up" ? "up" : "down";
  const model = await modelRow(modelId);
  if (!model) redirect("/admin/catalog?error=notfound");

  if (!(await moveModelImage(imageId, direction))) back(modelId);
  await audit(user, "model.image.move", "model", model.slug, `image #${imageId} ${direction}`);
  back(modelId, undefined, { saved_image: imageId });
}

export async function updateModelImageAction(formData: FormData) {
  const user = await requireAdmin(["owner", "admin"]);
  const imageId = Number(formData.get("imageId"));
  const modelId = Number(formData.get("modelId"));
  const model = await modelRow(modelId);
  if (!model) redirect("/admin/catalog?error=notfound");

  const kind = asKind(str(formData, "kind", 20));
  const angle = asAngle(str(formData, "angle", 20));
  const patch: Parameters<typeof updateModelImage>[1] = {};
  if (kind) patch.kind = kind;
  if (angle) patch.angle = angle;
  patch.alt = str(formData, "alt", 160);

  if (!(await updateModelImage(imageId, patch))) back(modelId, "notfound");
  await audit(user, "model.image.update", "model", model.slug, `image #${imageId}`);
  back(modelId, undefined, { saved_image: imageId });
}
