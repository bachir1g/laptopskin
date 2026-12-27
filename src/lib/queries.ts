import { all, get } from "./db";
import { parseJson } from "./db";
import { COLOR_ORDER, colorFamilies } from "./colors";
import { getPrimaryModelImageMap } from "./model-images";

export type ProductListItem = {
  id: number;
  designId: number;
  slug: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  category: string;
  svg: string;
  basePrice: number;
  compareAt: number | null;
  badge: string | null;
  palette: string;
  featured: number;
  popularity: number;
  createdAt: string;
};

const PRODUCT_SELECT = `SELECT p.id, d.slug, d.title_fr AS titleFr, d.title_ar AS titleAr, d.title_en AS titleEn,
  d.category, d.svg, p.base_price AS basePrice, p.compare_at_price AS compareAt, p.badge, d.palette,
  p.is_featured AS featured, d.popularity, p.created_at AS createdAt
  FROM products p JOIN designs d ON d.id = p.design_id`;

export async function getProducts(opts: {
  limit?: number;
  sort?: string;
  category?: string;
  q?: string;
  featured?: boolean;
  slugs?: string[];
} = {}): Promise<ProductListItem[]> {
  const where = ["p.is_active = 1", "d.is_active = 1"];
  const params: (string | number)[] = [];
  if (opts.category) {
    where.push("d.category = ?");
    params.push(opts.category);
  }
  if (opts.featured) where.push("p.is_featured = 1");
  if (opts.q) {
    where.push("(d.title_fr LIKE ? OR d.title_ar LIKE ? OR d.title_en LIKE ? OR d.slug LIKE ?)");
    const like = `%${opts.q}%`;
    params.push(like, like, like, like);
  }
  if (opts.slugs && opts.slugs.length > 0) {
    where.push(`d.slug IN (${opts.slugs.map(() => "?").join(",")})`);
    params.push(...opts.slugs);
  }
  const order =
    opts.sort === "newest"
      ? "p.id DESC"
      : opts.sort === "price_asc"
        ? "p.base_price ASC"
        : opts.sort === "price_desc"
          ? "p.base_price DESC"
          : "d.popularity DESC, p.id ASC";
  const limit = opts.limit ? ` LIMIT ${Math.max(1, Math.floor(opts.limit))}` : "";
  return all<ProductListItem>(`${PRODUCT_SELECT} WHERE ${where.join(" AND ")} ORDER BY ${order}${limit}`, ...params);
}

export type FinderModel = {
  id: number;
  slug: string;
  name: string;
  seriesId: number | null;
  status: string;
  templateId: number | null;
  templateStatus: string | null;
  lidWidth: number | null;
  lidHeight: number | null;
  coverages: number;
  image: { thumb: string; alt: string } | null;
};

export type FinderBrand = {
  id: number;
  slug: string;
  name: string;
  accent: string;
  series: { id: number; name: string }[];
  models: FinderModel[];
};

export async function getFinderData(): Promise<FinderBrand[]> {
  const brands = await all<{ id: number; slug: string; name: string; accent: string | null }>(
    "SELECT id, slug, name, accent FROM brands WHERE is_active = 1 ORDER BY sort",
  );
  const series = await all<{ id: number; brand_id: number; name: string }>(
    "SELECT id, brand_id, name FROM laptop_series ORDER BY sort",
  );
  const models = await all<{
    id: number;
    slug: string;
    name: string;
    brand_id: number;
    series_id: number | null;
    status: string;
    template_id: number | null;
    template_status: string | null;
    lid_width_mm: number | null;
    lid_height_mm: number | null;
    coverages: number;
  }>(
    `SELECT m.id, m.slug, m.name, m.brand_id, m.series_id, m.verification_status AS status,
       t.id AS template_id, t.verification_status AS template_status, t.lid_width_mm, t.lid_height_mm,
       (SELECT COUNT(*) FROM template_coverages tc WHERE tc.template_id = t.id AND tc.is_available = 1) AS coverages
     FROM laptop_models m LEFT JOIN device_templates t ON t.model_id = m.id
     WHERE m.is_active = 1 ORDER BY m.name`,
  );
  const primaryImages = await getPrimaryModelImageMap(models.map((m) => m.id));
  return brands.map((b) => ({
    id: b.id,
    slug: b.slug,
    name: b.name,
    accent: b.accent ?? "#101418",
    series: series.filter((s) => s.brand_id === b.id).map((s) => ({ id: s.id, name: s.name })),
    models: models
      .filter((m) => m.brand_id === b.id)
      .map((m) => {
        const img = primaryImages.get(m.id);
        return {
          id: m.id,
          slug: m.slug,
          name: m.name,
          seriesId: m.series_id,
          status: m.status,
          templateId: m.template_id,
          templateStatus: m.template_status,
          lidWidth: m.lid_width_mm,
          lidHeight: m.lid_height_mm,
          coverages: m.coverages,
          image: img ? { thumb: img.thumb, alt: img.alt } : null,
        };
      }),
  }));
}

export type ModelDetail = {
  id: number;
  slug: string;
  name: string;
  brandName: string;
  brandSlug: string;
  brandAccent: string;
  seriesName: string | null;
  productNumber: string | null;
  modelIdentifier: string | null;
  generation: string | null;
  releaseYear: number | null;
  screenSize: string | null;
  status: string;
  verificationSource: string | null;
  verificationDate: string | null;
  aliases: string[];
  template: TemplateDetail | null;
};

export type TemplateDetail = {
  id: number;
  name: string;
  version: string;
  status: string;
  source: string | null;
  verifiedAt: string | null;
  lidWidth: number | null;
  lidHeight: number | null;
  cornerRadius: number | null;
  cutPathSvg: string | null;
  coverages: {
    coverage: string;
    isAvailable: boolean;
    artworkWidthMm: number | null;
    artworkHeightMm: number | null;
    bleedMm: number;
    safeMarginMm: number;
    toleranceMm: number;
  }[];
};

export async function getModelBySlug(slug: string): Promise<ModelDetail | undefined> {
  const row = await get<{
    id: number;
    slug: string;
    name: string;
    brand_name: string;
    brand_slug: string;
    brand_accent: string | null;
    series_name: string | null;
    product_number: string | null;
    model_identifier: string | null;
    generation: string | null;
    release_year: number | null;
    screen_size: string | null;
    status: string;
    verification_source: string | null;
    verification_date: string | null;
    aliases: string;
  }>(
    `SELECT m.id, m.slug, m.name, b.name AS brand_name, b.slug AS brand_slug, b.accent AS brand_accent,
      s.name AS series_name, m.product_number, m.model_identifier, m.generation, m.release_year,
      m.screen_size, m.verification_status AS status, m.verification_source, m.verification_date, m.aliases
     FROM laptop_models m JOIN brands b ON b.id = m.brand_id
     LEFT JOIN laptop_series s ON s.id = m.series_id
     WHERE m.slug = ? AND m.is_active = 1`,
    slug,
  );
  if (!row) return undefined;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brandName: row.brand_name,
    brandSlug: row.brand_slug,
    brandAccent: row.brand_accent ?? "#101418",
    seriesName: row.series_name,
    productNumber: row.product_number,
    modelIdentifier: row.model_identifier,
    generation: row.generation,
    releaseYear: row.release_year,
    screenSize: row.screen_size,
    status: row.status,
    verificationSource: row.verification_source,
    verificationDate: row.verification_date,
    aliases: parseJson<string[]>(row.aliases, []),
    template: await getTemplateForModel(row.id),
  };
}

export async function getTemplateForModel(modelId: number): Promise<TemplateDetail | null> {
  const t = await get<{
    id: number;
    name: string;
    version: string;
    status: string;
    source: string | null;
    verified_at: string | null;
    lid_width_mm: number | null;
    lid_height_mm: number | null;
    corner_radius_mm: number | null;
    cut_path_svg: string | null;
  }>(
    `SELECT id, name, version, verification_status AS status, verification_source AS source, verified_at,
       lid_width_mm, lid_height_mm, corner_radius_mm, cut_path_svg
     FROM device_templates WHERE model_id = ? ORDER BY id DESC LIMIT 1`,
    modelId,
  );
  if (!t) return null;
  const covs = await all<{
    coverage: string;
    is_available: number;
    artwork_width_mm: number | null;
    artwork_height_mm: number | null;
    bleed_mm: number;
    safe_margin_mm: number;
    tolerance_mm: number;
  }>(
    `SELECT coverage, is_available, artwork_width_mm, artwork_height_mm, bleed_mm, safe_margin_mm, tolerance_mm
     FROM template_coverages WHERE template_id = ?`,
    t.id,
  );
  return {
    id: t.id,
    name: t.name,
    version: t.version,
    status: t.status,
    source: t.source,
    verifiedAt: t.verified_at,
    lidWidth: t.lid_width_mm,
    lidHeight: t.lid_height_mm,
    cornerRadius: t.corner_radius_mm,
    cutPathSvg: t.cut_path_svg,
    coverages: covs.map((c) => ({
      coverage: c.coverage,
      isAvailable: c.is_available === 1,
      artworkWidthMm: c.artwork_width_mm,
      artworkHeightMm: c.artwork_height_mm,
      bleedMm: c.bleed_mm,
      safeMarginMm: c.safe_margin_mm,
      toleranceMm: c.tolerance_mm,
    })),
  };
}

export type MaterialRow = {
  id: number;
  slug: string;
  nameFr: string;
  nameAr: string;
  nameEn: string;
  finish: string;
  descriptionFr: string | null;
  descriptionAr: string | null;
  descriptionEn: string | null;
  priceDelta: number;
};

export async function getMaterials(): Promise<MaterialRow[]> {
  return (await all<{
    id: number;
    slug: string;
    name_fr: string;
    name_ar: string;
    name_en: string;
    finish: string;
    description_fr: string | null;
    description_ar: string | null;
    description_en: string | null;
    price_delta: number;
  }>("SELECT * FROM materials WHERE is_active = 1 ORDER BY sort")).map((m) => ({
    id: m.id,
    slug: m.slug,
    nameFr: m.name_fr,
    nameAr: m.name_ar,
    nameEn: m.name_en,
    finish: m.finish,
    descriptionFr: m.description_fr,
    descriptionAr: m.description_ar,
    descriptionEn: m.description_en,
    priceDelta: m.price_delta,
  }));
}

export function getMaterialName(material: MaterialRow, locale: string): string {
  return locale === "ar" ? material.nameAr : locale === "en" ? material.nameEn : material.nameFr;
}

export async function getCoveragePrices(): Promise<Record<string, number>> {
  const rows = await all<{ coverage: string; price_delta: number }>("SELECT coverage, price_delta FROM coverage_prices");
  const out: Record<string, number> = {};
  for (const r of rows) out[r.coverage] = r.price_delta;
  return out;
}

export type DesignDetail = {
  designId: number;
  productId: number;
  slug: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  category: string;
  palette: string[];
  tags: string[];
  svg: string;
  artist: string | null;
  license: string;
  basePrice: number;
  compareAt: number | null;
  badge: string | null;
  popularity: number;
};

export async function getDesignBySlug(slug: string): Promise<DesignDetail | undefined> {
  const row = await get<{
    design_id: number;
    product_id: number;
    slug: string;
    title_fr: string;
    title_ar: string;
    title_en: string;
    category: string;
    palette: string;
    tags: string;
    svg: string;
    artist: string | null;
    license: string;
    base_price: number;
    compare_at_price: number | null;
    badge: string | null;
    popularity: number;
  }>(
    `SELECT d.id AS design_id, p.id AS product_id, d.slug, d.title_fr, d.title_ar, d.title_en, d.category,
       d.palette, d.tags, d.svg, d.artist, d.license, p.base_price, p.compare_at_price, p.badge, d.popularity
     FROM designs d JOIN products p ON p.design_id = d.id
     WHERE d.slug = ? AND d.is_active = 1 AND p.is_active = 1`,
    slug,
  );
  if (!row) return undefined;
  return {
    designId: row.design_id,
    productId: row.product_id,
    slug: row.slug,
    titleFr: row.title_fr,
    titleAr: row.title_ar,
    titleEn: row.title_en,
    category: row.category,
    palette: parseJson<string[]>(row.palette, []),
    tags: parseJson<string[]>(row.tags, []),
    svg: row.svg,
    artist: row.artist,
    license: row.license,
    basePrice: row.base_price,
    compareAt: row.compare_at_price,
    badge: row.badge,
    popularity: row.popularity,
  };
}

export async function getCategoryShowcase(): Promise<{ category: string; slug: string; svg: string; count: number }[]> {
  const rows = await all<{ category: string; slug: string; svg: string; count: number }>(
    `SELECT category, slug, svg, count FROM (
       SELECT d.category, d.slug, d.svg,
              (SELECT COUNT(*) FROM designs x WHERE x.is_active = 1 AND x.category = d.category) AS count,
              ROW_NUMBER() OVER (PARTITION BY d.category ORDER BY d.popularity DESC, d.id ASC) AS rn
       FROM designs d WHERE d.is_active = 1
     ) t WHERE rn = 1 ORDER BY count DESC`,
  );
  const counts = await all<{ category: string; count: number }>(
    "SELECT category, COUNT(*) AS count FROM designs WHERE is_active = 1 GROUP BY category",
  );
  const countMap = new Map(counts.map((c) => [c.category, c.count]));
  return rows.map((r) => ({ ...r, count: countMap.get(r.category) ?? r.count }));
}

export async function getApprovedReviews(limit = 6): Promise<{  id: number;
  author: string;
  rating: number;
  body: string | null;
  createdAt: string;
  designTitle: string | null;
}[]> {
  return (await all<{ id: number; author: string; rating: number; body: string | null; created_at: string; design_title: string | null }>(
    `SELECT r.id, r.author, r.rating, r.body, r.created_at, d.title_fr AS design_title
     FROM reviews r LEFT JOIN products p ON p.id = r.product_id LEFT JOIN designs d ON d.id = p.design_id
     WHERE r.status = 'approved' ORDER BY r.created_at DESC LIMIT ?`,
    limit,
  )).map((r) => ({ id: r.id, author: r.author, rating: r.rating, body: r.body, createdAt: r.created_at, designTitle: r.design_title }));
}

export async function getApprovedReviewsForProduct(productId: number): Promise<{
  id: number;
  author: string;
  rating: number;
  body: string | null;
  isVerified: boolean;
  createdAt: string;
}[]> {
  const rows = await all<{ id: number; author: string; rating: number; body: string | null; is_verified: number; created_at: string }>(
    "SELECT id, author, rating, body, is_verified, created_at FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC",
    productId,
  );
  return rows.map((r) => ({ id: r.id, author: r.author, rating: r.rating, body: r.body, isVerified: r.is_verified === 1, createdAt: r.created_at }));
}

export async function countModelsWithTemplate(): Promise<number> {
  const row = await get<{ c: number }>("SELECT COUNT(DISTINCT model_id) AS c FROM device_templates");
  return row?.c ?? 0;
}

export async function getStoreStats(): Promise<{ models: number; designs: number; wilayas: number; brands: number }> {
  const [models, designs, wilayas, brands] = await Promise.all([
    get<{ c: number }>("SELECT COUNT(*) AS c FROM laptop_models WHERE is_active = 1"),
    get<{ c: number }>("SELECT COUNT(*) AS c FROM designs WHERE is_active = 1"),
    get<{ c: number }>("SELECT COUNT(*) AS c FROM wilayas WHERE is_active = 1"),
    get<{ c: number }>("SELECT COUNT(*) AS c FROM brands WHERE is_active = 1"),
  ]);
  return {
    models: models?.c ?? 0,
    designs: designs?.c ?? 0,
    wilayas: wilayas?.c ?? 0,
    brands: brands?.c ?? 0,
  };
}

export type CatalogFilters = {
  category?: string;
  color?: string;
  sort?: string;
  q?: string;
  priceMin?: number;
  priceMax?: number;
  modelSlug?: string;
};

export type CatalogResult = {
  items: ProductListItem[];
  total: number;
  colors: { family: string; count: number }[];
  model: ModelDetail | null;
  modelCompatible: boolean;
};

export async function getCatalog(filters: CatalogFilters): Promise<CatalogResult> {
  let items = await getProducts({ category: filters.category, q: filters.q });
  const colors = new Map<string, number>();
  for (const p of items) {
    for (const fam of colorFamilies(parseJson<string[]>(p.palette, []))) {
      colors.set(fam, (colors.get(fam) ?? 0) + 1);
    }
  }
  if (filters.color) {
    items = items.filter((p) => colorFamilies(parseJson<string[]>(p.palette, [])).includes(filters.color as never));
  }
  if (filters.priceMin != null) items = items.filter((p) => p.basePrice >= filters.priceMin!);
  if (filters.priceMax != null) items = items.filter((p) => p.basePrice <= filters.priceMax!);
  if (filters.sort === "newest") items = [...items].sort((a, b) => b.id - a.id);
  else if (filters.sort === "price_asc") items = [...items].sort((a, b) => a.basePrice - b.basePrice);
  else if (filters.sort === "price_desc") items = [...items].sort((a, b) => b.basePrice - a.basePrice);
  else items = [...items].sort((a, b) => b.popularity - a.popularity);

  const model = filters.modelSlug ? (await getModelBySlug(filters.modelSlug)) ?? null : null;
  const modelCompatible = !!model?.template?.coverages.some(
    (c) => c.isAvailable && c.artworkWidthMm != null && c.artworkHeightMm != null,
  );
  if (model && !modelCompatible) items = [];

  return {
    items,
    total: items.length,
    colors: [...colors.entries()]
      .map(([family, count]) => ({ family, count }))
      .sort((a, b) => COLOR_ORDER.indexOf(a.family as never) - COLOR_ORDER.indexOf(b.family as never)),
    model,
    modelCompatible,
  };
}

export async function getQuickModels(): Promise<{ id: number; name: string; brand: string }[]> {
  return (await getFinderData()).flatMap((b) =>
    b.models.filter((m) => m.templateId && m.coverages > 0).map((m) => ({ id: m.id, name: m.name, brand: b.name })),
  );
}

export async function getCategoryCounts(): Promise<{ category: string; count: number }[]> {
  return all<{ category: string; count: number }>(
    "SELECT category, COUNT(*) AS count FROM designs WHERE is_active = 1 GROUP BY category ORDER BY category",
  );
}
