import fs from "node:fs";
import path from "node:path";

/**
 * Single gateway for catalogue media (design gallery + laptop model photos).
 *
 * When Supabase Storage env vars are present, files live in a public bucket
 * and are served straight from the CDN. Otherwise everything falls back to
 * the local `storage/` tree served by GET /api/files — so dev and tests keep
 * working without network access.
 *
 * Paths are always stored relative to the media root, e.g.
 * `designs/<slug>/artwork-flat-a1b2c3.webp`.
 */

const TYPES: Record<string, string> = {
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

export function supabaseConfigured(): boolean {
  return Boolean(env("SUPABASE_URL") && env("SUPABASE_SERVICE_KEY") && env("SUPABASE_BUCKET"));
}

function bucket(): string {
  return env("SUPABASE_BUCKET") || "lamsa-media";
}

function objectUrl(relPath: string, kind: "object" | "public"): string {
  const base = env("SUPABASE_URL").replace(/\/+$/, "");
  // Public objects live under /storage/v1/object/public/<bucket>/...,
  // not /storage/v1/public/... (that path 404s / gets blocked by ORB).
  if (kind === "public") return `${base}/storage/v1/object/public/${bucket()}/${relPath}`;
  return `${base}/storage/v1/object/${bucket()}/${relPath}`;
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

async function supabaseFetch(relPath: string, init: RequestInit): Promise<Response> {
  return fetch(objectUrl(relPath, "object"), {
    ...init,
    headers: {
      Authorization: `Bearer ${env("SUPABASE_SERVICE_KEY")}`,
      apikey: env("SUPABASE_SERVICE_KEY"),
      "Content-Type": contentTypeFor(relPath),
      ...(init.headers ?? {}),
    },
  });
}

/** Store one file. Returns the relative path to persist in the database. */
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
