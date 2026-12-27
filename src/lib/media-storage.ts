import fs from "node:fs";
import path from "node:path";

/**
 * Single gateway for media files.
 *
 * When Supabase Storage env vars are present, files live in Supabase buckets
 * and are served straight from the CDN. Otherwise everything falls back to
 * the local `storage/` tree served by GET /api/files — so dev and tests keep
 * working without network access.
 *
 * - Catalogue media (design + model images): public bucket `SUPABASE_BUCKET`.
 * - Customer artwork uploads: public bucket, `uploads/` prefix.
 * - Payment receipts: private bucket `SUPABASE_PRIVATE_BUCKET` (service key only).
 *
 * Paths are always stored relative to the media root, e.g.
 * `designs/<slug>/artwork-flat-a1b2c3.webp`, `uploads/<name>.png`.
 */

const TYPES: Record<string, string> = {
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  pdf: "application/pdf",
  tif: "image/tiff",
  tiff: "image/tiff",
};

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

export function supabaseConfigured(): boolean {
  return Boolean(env("SUPABASE_URL") && env("SUPABASE_SERVICE_KEY") && env("SUPABASE_BUCKET"));
}

export function privateStorageConfigured(): boolean {
  return Boolean(env("SUPABASE_URL") && env("SUPABASE_SERVICE_KEY") && env("SUPABASE_PRIVATE_BUCKET"));
}

function bucket(): string {
  return env("SUPABASE_BUCKET") || "lamsa-media";
}

function privateBucket(): string {
  return env("SUPABASE_PRIVATE_BUCKET") || "lamsa-private";
}

function storageBase(): string {
  return env("SUPABASE_URL").replace(/\/+$/, "");
}

function objectUrl(relPath: string, kind: "object" | "public", bucketName = bucket()): string {
  const base = storageBase();
  // Public objects live under /storage/v1/object/public/<bucket>/...,
  // not /storage/v1/public/... (that path 404s / gets blocked by ORB).
  if (kind === "public") return `${base}/storage/v1/object/public/${bucketName}/${relPath}`;
  return `${base}/storage/v1/object/${bucketName}/${relPath}`;
}

function mediaRoot(): string {
  return path.resolve(process.env.DATA_DIR || path.join(process.cwd(), "storage"));
}

function localAbs(relPath: string): string | null {
  // Reject traversal and absolute paths before touching the filesystem.
  if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(relPath)) return null;
  const abs = path.resolve(mediaRoot(), relPath);
  return abs.startsWith(mediaRoot() + path.sep) ? abs : null;
}

function contentTypeFor(relPath: string): string {
  const ext = path.extname(relPath).slice(1).toLowerCase();
  return TYPES[ext] ?? "application/octet-stream";
}

async function supabaseFetch(relPath: string, init: RequestInit, bucketName = bucket()): Promise<Response> {
  return fetch(objectUrl(relPath, "object", bucketName), {
    ...init,
    headers: {
      Authorization: `Bearer ${env("SUPABASE_SERVICE_KEY")}`,
      apikey: env("SUPABASE_SERVICE_KEY"),
      "Content-Type": contentTypeFor(relPath),
      ...(init.headers ?? {}),
    },
  });
}

/** Store one file in the public media bucket. Returns the relative path to persist in the database. */
export async function putMedia(relPath: string, data: Buffer): Promise<void> {
  if (supabaseConfigured()) {
    const res = await supabaseFetch(relPath, { method: "PUT", body: new Uint8Array(data) });
    if (!res.ok) throw new Error(`media upload failed (${res.status})`);
    return;
  }
  const abs = localAbs(relPath);
  if (!abs) throw new Error("invalid media path");
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, data);
}

/** Remove one file. Best-effort: a missing file is not an error. */
export async function deleteMedia(relPath: string | null | undefined): Promise<void> {
  if (!relPath) return;
  if (supabaseConfigured()) {
    try {
      const res = await supabaseFetch(relPath, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(`media delete failed (${res.status})`);
    } catch {
      /* an orphan object is preferable to a failed request */
    }
    return;
  }
  const abs = localAbs(relPath);
  if (!abs) return;
  try {
    if (fs.existsSync(abs)) fs.unlinkSync(abs);
  } catch {
    /* best-effort */
  }
}

/** Public URL for a stored path (Supabase CDN or the local files route). */
export function mediaUrl(relPath: string | null | undefined): string {
  if (!relPath) return "";
  if (/^https?:\/\//i.test(relPath)) return relPath;
  if (supabaseConfigured()) return objectUrl(relPath, "public");
  return `/api/files/${relPath}`;
}

/** True when the object exists in the media store (public bucket or local disk). */
export async function mediaExists(relPath: string): Promise<boolean> {
  if (supabaseConfigured()) {
    try {
      const res = await fetch(objectUrl(relPath, "object"), {
        method: "HEAD",
        headers: {
          Authorization: `Bearer ${env("SUPABASE_SERVICE_KEY")}`,
          apikey: env("SUPABASE_SERVICE_KEY"),
        },
        cache: "no-store",
      });
      return res.ok;
    } catch {
      return false;
    }
  }
  const abs = localAbs(relPath);
  return Boolean(abs && fs.existsSync(abs));
}

/* ------------------------------------------------------------ private files */

/** Store a payment receipt in the private bucket (never publicly readable). */
export async function putPrivate(relPath: string, data: Buffer): Promise<void> {
  if (privateStorageConfigured()) {
    const res = await supabaseFetch(relPath, { method: "PUT", body: new Uint8Array(data) }, privateBucket());
    if (!res.ok) throw new Error(`private upload failed (${res.status})`);
    return;
  }
  const abs = localAbs(`private/${relPath}`);
  if (!abs) throw new Error("invalid private path");
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, data);
}

/** Read a private receipt (service key only). Returns null when missing. */
export async function getPrivate(relPath: string): Promise<Buffer | null> {
  if (privateStorageConfigured()) {
    try {
      const res = await supabaseFetch(relPath, { method: "GET" }, privateBucket());
      if (!res.ok) return null;
      return Buffer.from(await res.arrayBuffer());
    } catch {
      return null;
    }
  }
  const abs = localAbs(`private/${relPath}`);
  if (!abs || !fs.existsSync(abs)) return null;
  return fs.readFileSync(abs);
}
