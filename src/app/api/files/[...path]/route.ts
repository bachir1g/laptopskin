import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { uploadsDir } from "@/lib/orders";
import { designsDir, isDesignImagePath } from "@/lib/design-images";
import { modelsDir, isModelImagePath } from "@/lib/model-images";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  pdf: "application/pdf",
  tif: "image/tiff",
  tiff: "image/tiff",
  webp: "image/webp",
};

/** Customer artwork lives flat under uploads/; catalogue media nests one level deep. */
function resolveRequest(parts: string[]): { file: string; root: string } | null {
  if (!parts || parts.length === 0) return null;

  if (parts[0] === "uploads") {
    const relative = parts.slice(1).join("/");
    if (!/^[A-Za-z0-9._-]+$/.test(relative)) return null;
    return { file: path.resolve(uploadsDir(), relative), root: uploadsDir() };
  }

  if (parts[0] === "designs") {
    const relative = parts.join("/");
    if (!isDesignImagePath(relative)) return null;
    return { file: path.resolve(designsDir(), relative.slice("designs/".length)), root: designsDir() };
  }

  if (parts[0] === "models") {
    const relative = parts.join("/");
    if (!isModelImagePath(relative)) return null;
    return { file: path.resolve(modelsDir(), relative.slice("models/".length)), root: modelsDir() };
  }

  return null;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params;
  const resolved = resolveRequest(parts ?? []);
  if (!resolved) return new NextResponse("Not found", { status: 404 });

  const { file, root } = resolved;
  if (!file.startsWith(path.resolve(root) + path.sep)) return new NextResponse("Not found", { status: 404 });
  if (!fs.existsSync(file)) return new NextResponse("Not found", { status: 404 });

  const ext = path.extname(file).slice(1).toLowerCase();
  const buffer = fs.readFileSync(file);
  const headers: Record<string, string> = {
    "Content-Type": TYPES[ext] ?? "application/octet-stream",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };
  if (ext === "svg") {
    headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";
  } else if (ext === "pdf") {
    headers["Content-Disposition"] = "attachment";
  }
  return new NextResponse(new Uint8Array(buffer), { headers });
}
