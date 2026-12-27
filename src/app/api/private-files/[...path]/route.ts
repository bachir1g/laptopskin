import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { getAdminSession } from "@/lib/auth";
import { getPrivate } from "@/lib/media-storage";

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

  const buffer = await getPrivate(relative);
  if (!buffer) return new NextResponse("Not found", { status: 404 });

  const ext = path.extname(relative).slice(1).toLowerCase();
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}
