import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getAdminSession } from "@/lib/auth";
import { privateDir } from "@/lib/orders";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  pdf: "application/pdf",
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const session = await getAdminSession();
  if (!session || session.kind !== "admin") return new NextResponse("Forbidden", { status: 403 });

  const { path: parts } = await params;
  const relative = (parts ?? []).join("/");
  if (!/^[A-Za-z0-9._-]+$/.test(relative)) return new NextResponse("Not found", { status: 404 });

  const root = privateDir();
  const file = path.resolve(root, relative);
  if (!file.startsWith(path.resolve(root) + path.sep)) return new NextResponse("Not found", { status: 404 });
  if (!fs.existsSync(file)) return new NextResponse("Not found", { status: 404 });

  const ext = path.extname(file).slice(1).toLowerCase();
  const buffer = fs.readFileSync(file);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}
