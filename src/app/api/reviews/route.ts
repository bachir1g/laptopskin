import { NextRequest, NextResponse } from "next/server";
import { get, run } from "@/lib/db";
import { clientIp, jsonError, sameOrigin } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(`review:${clientIp(req)}`, 5, 60 * 60 * 1000)) return jsonError(429, "too_many_attempts");

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "invalid_request");

  const productId = Number(body.productId);
  const author = String(body.author ?? "").trim().slice(0, 60);
  const rating = Number(body.rating);
  const text = String(body.body ?? "").trim().slice(0, 600);

  if (!Number.isInteger(productId) || !(await get("SELECT id FROM products WHERE id = ?", productId))) return jsonError(400, "invalid_product");
  if (author.length < 2) return jsonError(400, "invalid_name", "author");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return jsonError(400, "invalid_rating", "rating");

  await run("INSERT INTO reviews (product_id, author, rating, body, status) VALUES (?, ?, ?, ?, 'pending')", productId, author, rating, text || null);
  return NextResponse.json({ ok: true });
}
