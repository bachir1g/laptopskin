import { NextRequest, NextResponse } from "next/server";
import { getOrderByReference, getOrderItems, getOrderEvents } from "@/lib/orders";
import { normalizeAlgerianPhone } from "@/lib/phone";
import { clientIp, jsonError, sameOrigin } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(`track:${clientIp(req)}`, 12, 10 * 60 * 1000)) return jsonError(429, "too_many_attempts");

  const body = (await req.json().catch(() => null)) as { reference?: string; phone?: string } | null;
  const reference = String(body?.reference ?? "").trim().toUpperCase();
  const phone = normalizeAlgerianPhone(String(body?.phone ?? ""));
  if (!reference || !phone) return jsonError(400, "invalid_request");

  const order = await getOrderByReference(reference);
  if (!order || order.phone !== phone) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  const [rawItems, rawEvents] = await Promise.all([getOrderItems(order.id), getOrderEvents(order.id)]);
  const items = rawItems.map((i) => ({ title: i.design_title, quantity: i.quantity, model: i.model_label }));
  const events = rawEvents.map((e) => ({ status: e.status, note: e.note, createdAt: e.created_at }));

  return NextResponse.json({
    ok: true,
    order: {
      reference: order.reference,
      status: order.status,
      createdAt: order.created_at,
      wilaya: order.wilaya_name,
      wilayaCode: order.wilaya_code,
      deliveryMethod: order.delivery_method,
      total: order.total,
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      trackingNumber: order.tracking_number,
      items,
      events,
    },
  });
}
