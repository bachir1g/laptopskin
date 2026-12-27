import { NextRequest, NextResponse } from "next/server";
import { getProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const slugsParam = req.nextUrl.searchParams.get("slugs") ?? "";
  const slugs = slugsParam
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9-]{1,80}$/.test(s))
    .slice(0, 60);
  if (slugs.length === 0) return NextResponse.json({ items: [] });
  const items = (await getProducts({ slugs })).map((p) => ({
    slug: p.slug,
    titleFr: p.titleFr,
    titleAr: p.titleAr,
    titleEn: p.titleEn,
    basePrice: p.basePrice,
    category: p.category,
  }));
  return NextResponse.json({ items });
}
