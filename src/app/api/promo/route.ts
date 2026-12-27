import { NextRequest, NextResponse } from "next/server";
import { get } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") ?? "").trim().toUpperCase();
  if (!code) return NextResponse.json({ valid: false });
  const row = await get<{ percent: number }>(
    "SELECT percent FROM promo_codes WHERE code = ? AND is_active = 1 AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)",
    code,
  );
  return NextResponse.json(row ? { valid: true, percent: row.percent } : { valid: false });
}
