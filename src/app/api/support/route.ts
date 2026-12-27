import { NextRequest, NextResponse } from "next/server";
import { run } from "@/lib/db";
import { normalizeAlgerianPhone } from "@/lib/phone";
import { clientIp, jsonError, sameOrigin } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(`support:${clientIp(req)}`, 6, 60 * 60 * 1000)) return jsonError(429, "too_many_attempts");

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "invalid_request");

  const name = String(body.name ?? "").trim();
  const phone = normalizeAlgerianPhone(String(body.phone ?? ""));
  const message = String(body.message ?? "").trim();
  if (name.length < 2 || name.length > 80) return jsonError(400, "invalid_name", "name");
  if (!phone) return jsonError(400, "invalid_phone", "phone");
  if (message.length < 5 || message.length > 1000) return jsonError(400, "invalid_message", "message");

  const imagePath = String(body.imagePath ?? "");
  if (imagePath && !/^uploads\/[A-Za-z0-9._-]+$/.test(imagePath)) return jsonError(400, "invalid_file");

  await run(
    `INSERT INTO support_requests (name, phone, brand, model, order_reference, message, image_path)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    name,
    phone,
    String(body.brand ?? "").slice(0, 60) || null,
    String(body.model ?? "").slice(0, 80) || null,
    String(body.orderReference ?? "").slice(0, 40) || null,
    message,
    imagePath || null,
  );
  return NextResponse.json({ ok: true });
}
