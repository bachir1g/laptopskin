import { NextRequest, NextResponse } from "next/server";
import { searchAll } from "@/lib/search";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const rawLocale = req.nextUrl.searchParams.get("locale") ?? "ar";
  const locale = isLocale(rawLocale) ? rawLocale : "ar";
  if (q.trim().length < 2) return NextResponse.json({ groups: [] });
  try {
    return NextResponse.json({ groups: await searchAll(q, locale) });
  } catch {
    return NextResponse.json({ groups: [] }, { status: 500 });
  }
}
