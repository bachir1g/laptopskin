import { all } from "./db";
import type { Locale } from "./i18n/config";

export type SearchItem = { title: string; subtitle?: string; href: string };
export type SearchGroup = { type: string; label: string; items: SearchItem[] };

const GROUP_LABELS: Record<string, Record<Locale, string>> = {
  models: { fr: "Laptops", ar: "الحواسيب", en: "Laptops" },
  designs: { fr: "Designs", ar: "التصاميم", en: "Designs" },
  brands: { fr: "Marques", ar: "الماركات", en: "Brands" },
};

export function normalizeSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u064b-\u0652\u0670\u06d6-\u06ed]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function matchScore(query: string, fields: (string | null | undefined)[]): number {
  const q = normalizeSearch(query);
  if (!q) return 0;
  const qTokens = q.split(" ");
  let best = 0;
  for (const field of fields) {
    const f = normalizeSearch(field ?? "");
    if (!f) continue;
    if (f === q) return 120;
    if (f.startsWith(q)) best = Math.max(best, 100);
    else if (f.includes(q)) best = Math.max(best, 80);
    else if (qTokens.every((t) => f.includes(t))) best = Math.max(best, 70);
    else if (
      qTokens.length <= 4 &&
      qTokens.every((t) => f.split(" ").some((ft) => ft.startsWith(t) || (t.length > 3 && levenshtein(t, ft, 1) <= 1)))
    ) {
      best = Math.max(best, 45);
    }
  }
  return best;
}

type ModelRow = {
  slug: string;
  name: string;
  product_number: string | null;
  model_identifier: string | null;
  aliases: string;
  brand: string;
  brand_slug: string;
  series: string | null;
};

type DesignRow = {
  slug: string;
  title_fr: string;
  title_ar: string;
  title_en: string;
  category: string;
};

export async function searchAll(query: string, locale: Locale): Promise<SearchGroup[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const models = await all<ModelRow>(
    `SELECT m.slug, m.name, m.product_number, m.model_identifier, m.aliases, b.name AS brand, b.slug AS brand_slug, s.name AS series
     FROM laptop_models m
     JOIN brands b ON b.id = m.brand_id
     LEFT JOIN laptop_series s ON s.id = m.series_id
     WHERE m.is_active = 1`,
  );
  const designs = await all<DesignRow>(
    "SELECT slug, title_fr, title_ar, title_en, category FROM designs WHERE is_active = 1",
  );
  const brands = await all<{ slug: string; name: string }>("SELECT slug, name FROM brands WHERE is_active = 1");

  const modelHits = models
    .map((m) => {
      const aliases = safeAliases(m.aliases);
      return {
        m,
        score: matchScore(q, [m.name, m.brand, m.series, m.product_number, m.model_identifier, ...aliases]),
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ m }) => ({
      title: m.name,
      subtitle: [m.brand, m.series, m.product_number].filter(Boolean).join(" · "),
      href: `/${locale}/finder?model=${encodeURIComponent(m.slug)}`,
    }));

  const designHits = designs
    .map((d) => ({
      d,
      score: matchScore(q, [d.title_fr, d.title_ar, d.title_en, d.slug, d.category]),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ d }) => ({
      title: locale === "ar" ? d.title_ar : locale === "fr" ? d.title_fr : d.title_en,
      subtitle: d.category,
      href: `/${locale}/product/${d.slug}`,
    }));

  const brandHits = brands
    .map((b) => ({ b, score: matchScore(q, [b.name]) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ b }) => ({ title: b.name, href: `/${locale}/brands/${b.slug}` }));

  const groups: SearchGroup[] = [];
  if (modelHits.length) groups.push({ type: "models", label: GROUP_LABELS.models[locale], items: modelHits });
  if (designHits.length) groups.push({ type: "designs", label: GROUP_LABELS.designs[locale], items: designHits });
  if (brandHits.length) groups.push({ type: "brands", label: GROUP_LABELS.brands[locale], items: brandHits });
  return groups;
}

function safeAliases(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
