import { NextRequest, NextResponse } from "next/server";
import { run } from "@/lib/db";
import { clientIp, jsonError, sameOrigin } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(`news:${clientIp(req)}`, 8, 60 * 60 * 1000)) return jsonError(429, "too_many_attempts");

  const body = (await req.json().catch(() => null)) as { email?: string; locale?: string } | null;
  const email = String(body?.email ?? "").trim().toLowerCase().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError(400, "invalid_email");

  await run("INSERT INTO newsletter (email, locale) VALUES (?, ?) ON CONFLICT DO NOTHING", email, String(body?.locale ?? "ar").slice(0, 5));
  return NextResponse.json({ ok: true });
}
