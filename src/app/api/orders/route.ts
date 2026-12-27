import { NextRequest, NextResponse } from "next/server";
import { createOrder, type CreateOrderInput } from "@/lib/orders";
import { clientIp, jsonError, sameOrigin } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { getCustomerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(`order:${clientIp(req)}`, 12, 60 * 60 * 1000)) return jsonError(429, "too_many_attempts");

  let body: Partial<CreateOrderInput> | null = null;
  try {
    body = (await req.json()) as Partial<CreateOrderInput>;
  } catch {
    return jsonError(400, "invalid_request");
  }
  if (!body || typeof body !== "object") return jsonError(400, "invalid_request");

  const session = await getCustomerSession();

  const result = await createOrder({
    name: String(body.name ?? ""),
    phone: String(body.phone ?? ""),
    phone2: body.phone2 ? String(body.phone2) : undefined,
    email: body.email ? String(body.email) : undefined,
    wilayaCode: Number(body.wilayaCode),
    commune: String(body.commune ?? ""),
    address: String(body.address ?? ""),
    deliveryNote: body.deliveryNote ? String(body.deliveryNote) : undefined,
    deliveryMethod: body.deliveryMethod === "office" ? "office" : "home",
    paymentMethod: (["cod", "baridimob", "ccp", "cib", "edahabia"] as const).includes(body.paymentMethod as never)
      ? (body.paymentMethod as CreateOrderInput["paymentMethod"])
      : "cod",
    items: Array.isArray(body.items)
      ? body.items.map((i) => ({
          kind: i?.kind === "custom" ? ("custom" as const) : ("product" as const),
          productId: i?.productId ? Number(i.productId) : undefined,
          modelId: Number(i?.modelId),
          coverage: String(i?.coverage ?? ""),
          materialId: Number(i?.materialId),
          quantity: Number(i?.quantity ?? 1),
          customText: i?.customText ? String(i.customText) : undefined,
          artworkPath: i?.artworkPath ? String(i.artworkPath) : undefined,
        }))
      : [],
    promoCode: body.promoCode ? String(body.promoCode) : undefined,
    locale: String(body.locale ?? "ar").slice(0, 5),
    confirmModel: body.confirmModel === true,
    accountId: session?.kind === "customer" ? session.id : undefined,
  });

  if (!result.ok) return jsonError(400, result.error, result.field);
  return NextResponse.json(result, { status: 201 });
}
