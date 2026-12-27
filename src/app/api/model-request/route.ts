import { NextRequest, NextResponse } from "next/server";
import { run } from "@/lib/db";
import { normalizeAlgerianPhone } from "@/lib/phone";
import { clientIp, jsonError, sameOrigin } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(`modelreq:${clientIp(req)}`, 6, 60 * 60 * 1000)) return jsonError(429, "too_many_attempts");

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "invalid_request");

  const brand = String(body.brand ?? "").trim().slice(0, 60);
  const model = String(body.model ?? "").trim().slice(0, 80);
  const phone = normalizeAlgerianPhone(String(body.phone ?? ""));
  const email = String(body.email ?? "").trim().slice(0, 120);
  if (!brand && !model) return jsonError(400, "invalid_model", "model");
  if (!phone) return jsonError(400, "invalid_phone", "phone");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError(400, "invalid_email", "email");

  const photoPath = String(body.photoPath ?? "");
  if (photoPath && !/^uploads\/[A-Za-z0-9._-]+$/.test(photoPath)) return jsonError(400, "invalid_file");

  await run(
    `INSERT INTO model_requests (brand, model, product_number, phone, email, message, photo_path)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    brand || null,
    model || null,
    String(body.productNumber ?? "").slice(0, 60) || null,
    phone,
    email || null,
    String(body.message ?? "").slice(0, 1000) || null,
    photoPath || null,
  );
  return NextResponse.json({ ok: true });
}
