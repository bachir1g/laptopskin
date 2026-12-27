import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import {
  getApprovedReviewsForProduct,
  getCoveragePrices,
  getDesignBySlug,
  getFinderData,
  getMaterials,
  getProducts,
  getQuickModels,
  getTemplateForModel,
} from "@/lib/queries";
import { categoryLabel, localTitle, materialName } from "@/lib/localize";
import { formatDZD, formatDate } from "@/lib/money";
import { COVERAGE_LABELS } from "@/lib/print";
import { getDesignImages, getPrimaryImageMap } from "@/lib/design-images";
import { getModelGalleryMap } from "@/lib/model-images";
import { buildGalleryImages } from "@/lib/gallery";
import { ProductGallery } from "@/components/store/product-gallery";
import { PurchasePanel, type PanelModel } from "@/components/store/purchase-panel";
import { WishlistButton } from "@/components/store/wishlist-button";
import { ReviewForm } from "@/components/store/review-form";
import { ProductCard } from "@/components/store/product-card";
import { SectionHead } from "@/components/store/section";
import { Info, Shield, Star, Truck, Clock, CircleCheck, Scissors } from "@/components/ui/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const design = await getDesignBySlug(slug);
  if (!design) return {};
  const loc: Locale = isLocale(locale) ? locale : "ar";
  const title = localTitle(design, loc);
  return {
    title,
    description: `${title} - ${getDictionary(loc).meta.description}`,
    alternates: { canonical: `/${loc}/product/${slug}` },
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ model?: string }>;
}) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const { model: initialModelSlug } = await searchParams;
  const dict = getDictionary(locale);
  const L = (p: string) => `/${locale}${p}`;
  const design = await getDesignBySlug(slug);
  if (!design) notFound();

  const title = localTitle(design, locale);
  const [materials, coveragePrices, finder, quickModels, relatedRaw, reviews, designImages] = await Promise.all([
    getMaterials(),
    getCoveragePrices(),
    getFinderData(),
    getQuickModels(),
    getProducts({ category: design.category, limit: 5 }),
    getApprovedReviewsForProduct(design.productId),
    getDesignImages(design.designId),
  ]);
  const related = relatedRaw.filter((p) => p.slug !== design.slug).slice(0, 4);
  const relatedImages = await getPrimaryImageMap(related.map((p) => p.slug));
  const galleryImages = buildGalleryImages(designImages, dict, locale);

  const panelModels: PanelModel[] = await Promise.all(
    finder.flatMap((b) =>
      b.models
        .filter((m) => m.templateId && m.coverages > 0)
        .map(async (m) => {
          const t = await getTemplateForModel(m.id);
          return {
            id: m.id,
            slug: m.slug,
            name: m.name,
            brand: b.name,
            status: m.status,
            template: t
              ? {
                  id: t.id,
                  version: t.version,
                  status: t.status,
                  source: t.source,
                  coverages: t.coverages.map((c) => ({
                    coverage: c.coverage,
                    is_available: c.isAvailable ? 1 : 0,
                    artwork_width_mm: c.artworkWidthMm,
                    artwork_height_mm: c.artworkHeightMm,
                    bleed_mm: c.bleedMm,
                    safe_margin_mm: c.safeMarginMm,
                    tolerance_mm: c.toleranceMm,
                  })),
                }
              : null,
          };
        }),
    ),
  );

  const availableCoverages = [...new Set(panelModels.flatMap((m) => m.template?.coverages.filter((c) => c.is_available && c.artwork_width_mm).map((c) => c.coverage) ?? []))];
  const anyProvisional = panelModels.some((m) => m.template?.status === "provisional");

  const modelGalleries = await getModelGalleryMap(panelModels.map((m) => m.id));
  for (const m of panelModels) {
    m.images = modelGalleries.get(m.id) ?? [];
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    description: dict.product.descriptionText,
    brand: { "@type": "Brand", name: "Lamsa" },
    category: categoryLabel(dict, design.category),
    offers: {
      "@type": "Offer",
      priceCurrency: "DZD",
      price: design.basePrice,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <div className="container-page py-7 md:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
        <Link href={L("/shop")} className="hover:text-ink">{dict.nav.shop}</Link>
        <span aria-hidden="true">/</span>
        <Link href={L(`/shop?category=${design.category}`)} className="hover:text-ink">{categoryLabel(dict, design.category)}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <div className="min-w-0 lg:sticky lg:top-32 lg:self-start">
          <ProductGallery
            slug={design.slug}
            svg={design.svg}
            alt={title}
            palette={design.palette}
            license={`${dict.product.license} · Lamsa Studio`}
            note={galleryImages.length > 0 ? dict.product.photoNote : dict.product.interiorMockupNote}
            labels={{ back: dict.product.viewBack, inner: dict.product.viewInner, art: dict.product.viewArtwork }}
            images={galleryImages}
          />
          {anyProvisional ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-warning/30 bg-warning/8 px-3 py-2 text-[11px] leading-relaxed text-warning">
              <Info size={13} className="mt-0.5 shrink-0" />
              {dict.finder.provisionalHint}
            </p>
          ) : null}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={L(`/shop?category=${design.category}`)} className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-lime">
              {categoryLabel(dict, design.category)}
            </Link>
            <span className="text-[11px] text-muted">{dict.product.designBy}</span>
          </div>
          <h1 className="display-title mt-3 text-[clamp(2rem,3.6vw,3rem)] leading-[1.05]">{title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
            <span className="flex items-center gap-1">
              <Star size={13} className="text-clay" fill="currentColor" />
              {reviews.length > 0
                ? `${(reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1)} (${reviews.length})`
                : dict.product.reviewsEmpty}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1"><Clock size={13} /> {dict.product.madeToOrder}</span>
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-2xl font-bold">{formatDZD(design.basePrice, locale)}</p>
            <WishlistButton slug={design.slug} labelAdd={dict.product.addToWishlist} labelIn={dict.product.wishlisted} title={title} />
          </div>

          <div className="mt-5">
            <PurchasePanel
              locale={locale}
              dict={dict}
              product={{
                productId: design.productId,
                designId: design.designId,
                slug: design.slug,
                title,
                svg: design.svg,
                basePrice: design.basePrice,
              }}
              models={panelModels}
              materials={materials.map((m) => ({ id: m.id, name: materialName(m, locale), delta: m.priceDelta, finish: m.finish }))}
              coveragePrices={coveragePrices}
              initialModelSlug={initialModelSlug}
            />
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-6 border-t border-ink/10 pt-8 md:grid-cols-2 md:gap-10">
        <section>
          <h2 className="display-title text-[26px]">{dict.product.description}</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{dict.product.descriptionText}</p>
          <ul className="mt-4 space-y-2 text-[12.5px] text-ink-3">
            <li className="flex items-center gap-2"><Scissors size={15} className="text-vermilion" /> {dict.home.whyItems[1].text}</li>
            <li className="flex items-center gap-2"><Shield size={15} className="text-vermilion" /> {dict.home.whyItems[2].text}</li>
            <li className="flex items-center gap-2"><Truck size={15} className="text-vermilion" /> {dict.product.deliveryInfo}</li>
            <li className="flex items-center gap-2"><Clock size={15} className="text-vermilion" /> {dict.product.productionTime}</li>
          </ul>
        </section>
        <section>
          <h2 className="display-title text-[26px]">{dict.product.specs}</h2>
          <dl className="mt-2 divide-y divide-ink/10 overflow-hidden rounded-2xl border-[1.5px] border-ink bg-cream text-[12.5px]">
            {[
              [dict.common.model, `${panelModels.length} ${dict.finder.modelsCount}`],
              [dict.product.coverage, availableCoverages.map((c) => (COVERAGE_LABELS[c] ? COVERAGE_LABELS[c][locale] : c)).join(" · ") || "—"],
              [dict.product.material, materials.map((m) => materialName(m, locale)).join(" · ")],
              [dict.product.specsDpi, "300 DPI"],
              [dict.product.license, "Lamsa Studio · original"],
              [dict.product.madeToOrder, dict.product.productionTime],
            ].map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-4 px-4 py-2.5">
                <dt className="text-muted">{k}</dt>
                <dd className="text-end font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="mt-12 border-t border-ink/10 pt-8">
        <h2 className="text-lg font-semibold">{dict.product.reviews} {reviews.length > 0 ? <span className="text-muted">({reviews.length})</span> : null}</h2>
        {reviews.length === 0 ? (
          <p className="mt-2 text-[13px] text-muted">{dict.product.reviewsEmpty}</p>
        ) : (
          <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-2xl border border-ink/10 bg-white/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex gap-0.5 text-clay">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={13} fill={i < r.rating ? "currentColor" : "none"} className={i < r.rating ? "" : "opacity-25"} />
                    ))}
                  </span>
                  <span className="text-[10.5px] text-muted">{formatDate(r.createdAt, locale)}</span>
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-ink-3">{r.body}</p>
                <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-muted">
                  {r.author}
                  {r.isVerified ? <span className="inline-flex items-center gap-0.5 text-success"><CircleCheck size={12} /> {dict.product.verified}</span> : null}
                </p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 max-w-xl">
          <ReviewForm productId={design.productId} dict={dict} />
        </div>
      </section>

      {related.length > 0 ? (
        <section className="mt-12 border-t border-ink/10 pt-8">
          <SectionHead title={dict.product.related} />
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  productId: p.id,
                  designId: p.designId,
                  slug: p.slug,
                  title: localTitle({ titleFr: p.titleFr, titleAr: p.titleAr, titleEn: p.titleEn }, locale),
                  basePrice: p.basePrice,
                  palette: p.palette ? JSON.parse(p.palette) : [],
                  compareAt: p.compareAt,
                  category: p.category,
                  badge: p.badge,
                  image: relatedImages.get(p.slug) ?? null,
                }}
                locale={locale}
                dict={dict}
                models={quickModels}
                defaultMaterialId={materials[0].id}
                defaultMaterialName={materialName(materials[0], locale)}
                categoryLabel={categoryLabel(dict, p.category)}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
