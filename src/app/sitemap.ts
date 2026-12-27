import type { MetadataRoute } from "next";
import { all } from "@/lib/db";

export const dynamic = "force-dynamic";

const base = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const locales = ["ar", "fr", "en"];
  const staticPaths = ["", "/shop", "/finder", "/custom", "/brands", "/track", "/support", "/faq", "/about", "/shipping", "/returns", "/privacy", "/terms", "/sizing", "/installation"];
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of locales) {
    for (const p of staticPaths) {
      entries.push({ url: `${base()}/${locale}${p}`, lastModified: new Date(), priority: p === "" ? 1 : 0.6 });
    }
  }
  try {
    const [designs, brands] = await Promise.all([
      all<{ slug: string }>("SELECT slug FROM designs WHERE is_active = 1"),
      all<{ slug: string }>("SELECT slug FROM brands WHERE is_active = 1"),
    ]);
    for (const locale of locales) {
      for (const d of designs) entries.push({ url: `${base()}/${locale}/product/${d.slug}`, priority: 0.8 });
      for (const b of brands) entries.push({ url: `${base()}/${locale}/brands/${b.slug}`, priority: 0.7 });
    }
  } catch {
    // database not ready at build time: static entries only
  }
  return entries;
}
