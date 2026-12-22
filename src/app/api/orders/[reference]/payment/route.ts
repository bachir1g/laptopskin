import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getOrderByReference, getOrderPayment, privateDir } from "@/lib/orders";
import { getAdminSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, jsonError, sameOrigin } from "@/lib/api";
import { run } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ reference: string }> }) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(`pay:${clientIp(req)}`, 10, 60 * 60 * 1000)) return jsonError(429, "too_many_attempts");

  const { reference } = await params;
  const order = getOrderByReference(reference);
  if (!order) return jsonError(404, "not_found");

  const form = await req.formData();
  const access = String(form.get("access") ?? "");
  const admin = await getAdminSession();
  if (!admin && access !== order.access_token) return jsonError(403, "forbidden");

  const payment = getOrderPayment(order.id);
  if (!payment || (payment.method !== "baridimob" && payment.method !== "ccp")) return jsonError(400, "invalid_payment");
  if (payment.status !== "unpaid" && payment.status !== "awaiting_verification") return jsonError(400, "invalid_status");

  const txRef = String(form.get("transactionRef") ?? "").trim();
  if (txRef.length < 4 || txRef.length > 60) return jsonError(400, "invalid_reference");

  let receiptPath: string | null = null;
  const file = form.get("receipt");
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return jsonError(400, "file_too_large");
    const ext = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : file.type === "application/pdf" ? "pdf" : null;
    if (!ext) return jsonError(400, "unsupported_type");
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.mkdirSync(privateDir(), { recursive: true });
    const name = `receipt-${order.id}-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(privateDir(), name), buffer);
    receiptPath = name;
  }

  run(
    "UPDATE payments SET reference = ?, receipt_path = COALESCE(?, receipt_path), status = 'awaiting_verification' WHERE id = ?",
    txRef,
    receiptPath,
    payment.id,
  );
  run("UPDATE orders SET payment_status = 'awaiting_verification', updated_at = datetime('now') WHERE id = ?", order.id);
  run(
    "INSERT INTO order_events (order_id, status, note, actor) VALUES (?, ?, ?, 'customer')",
    order.id,
    order.status,
    "Payment proof submitted",
  );

  return NextResponse.json({ ok: true });
}
