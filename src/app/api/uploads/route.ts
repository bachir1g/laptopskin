import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { readImageMeta } from "@/lib/image-meta";
import { clientIp, jsonError, sameOrigin } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { uploadsDir } from "@/lib/orders";
import { isSvgSafe, UPLOAD_ALLOWED, UPLOAD_MAX_SIZE } from "@/lib/upload";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(`upload:${clientIp(req)}`, 40, 60 * 60 * 1000)) return jsonError(429, "too_many_attempts");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError(400, "invalid_request");
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return jsonError(400, "missing_file");
  if (file.size > UPLOAD_MAX_SIZE) return jsonError(400, "file_too_large");

  const ext = UPLOAD_ALLOWED.get(file.type);
  if (!ext) return jsonError(400, "unsupported_type");

  const buffer = Buffer.from(await file.arrayBuffer());
  const meta = readImageMeta(buffer, file.type);
  if (meta.kind === "unknown") return jsonError(400, "unsupported_type");
  if (meta.kind === "svg" && !isSvgSafe(buffer.toString("utf8"))) return jsonError(400, "unsafe_file");

  const dir = uploadsDir();
  fs.mkdirSync(dir, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(dir, name), buffer);

  return NextResponse.json({
    ok: true,
    path: `uploads/${name}`,
    url: `/api/files/uploads/${name}`,
    meta,
  });
}
