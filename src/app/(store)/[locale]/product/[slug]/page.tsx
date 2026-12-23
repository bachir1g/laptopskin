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
import { DesignArt, LaptopMockup } from "@/components/ui/design-visual";
import { LaptopHero } from "@/components/ui/laptop-hero";
import { PurchasePanel, type PanelModel } from "@/components/store/purchase-panel";
import { WishlistButton } from "@/components/store/wishlist-button";
import { ReviewForm } from "@/components/store/review-form";
import { ProductCard } from "@/components/store/product-card";
import { SectionHead } from "@/components/store/section";
import { Info, Shield, Star, Truck, Clock, CircleCheck, Scissors } from "@/components/ui/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const design = getDesignBySlug(slug);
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
  const design = getDesignBySlug(slug);
  if (!design) notFound();

  const title = localTitle(design, locale);
  const materials = getMaterials();
  const coveragePrices = getCoveragePrices();
  const finder = getFinderData();
  const quickModels = getQuickModels();
  const related = getProducts({ category: design.category, limit: 5 }).filter((p) => p.slug !== design.slug).slice(0, 4);
  const reviews = getApprovedReviewsForProduct(design.productId);

  const panelModels: PanelModel[] = finder.flatMap((b) =>
    b.models
      .filter((m) => m.templateId && m.coverages > 0)
      .map((m) => {
        const t = getTemplateForModel(m.id);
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
  );

  const availableCoverages = [...new Set(panelModels.flatMap((m) => m.template?.coverages.filter((c) => c.is_available && c.artwork_width_mm).map((c) => c.coverage) ?? []))];
  const anyProvisional = panelModels.some((m) => m.template?.status === "provisional");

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
        <div className="lg:sticky lg:top-32 lg:self-start">
          <div className="stage-grain relative overflow-hidden rounded-3xl border border-white/10 bg-ink shadow-[0_50px_100px_-45px_rgba(16,20,24,0.7)]">
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_15%,#26331B_0%,#12171C_55%,#07090B_100%)]" />
            <div aria-hidden="true" className="animate-glow absolute -end-10 top-4 size-56 rounded-full bg-lime/20 blur-[80px]" />
            <LaptopHero svg={design.svg} alt={title} className="relative w-full" />
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2.5">
            <div className="overflow-hidden rounded-xl border border-ink/10">
              <DesignArt slug={design.slug} alt="" className="aspect-[4/3]" />
            </div>
            <div className="overflow-hidden rounded-xl border border-ink/10 bg-white">
              <LaptopMockup slug={design.slug} alt="" className="aspect-[4/3] w-full p-1" />
            </div>
            <div className="flex aspect-[4/3] flex-col justify-between rounded-xl border border-ink/10 bg-white p-2.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted">{dict.product.license}</p>
              <div className="flex gap-1">
                {design.palette.map((c) => (
                  <span key={c} className="size-4 rounded-full border border-ink/10" style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
          </div>
          {anyProvisional ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-warning/8 px-3 py-2 text-[11px] leading-relaxed text-warning">
              <Info size={13} className="mt-0.5 shrink-0" />
              {dict.finder.provisionalHint}
            </p>
          ) : null}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={L(`/shop?category=${design.category}`)} className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-lime">
              {categoryLabel(dict, design.category)}
            </Link>
            <span className="text-[11px] text-muted">{dict.product.designBy}</span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-[38px]">{title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
            <span className="flex items-center gap-1"><Star size={13} className="text-clay" fill="currentColor" /> {reviews.length > 0 ? `${(reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1)} (${reviews.length})` : dict.product.reviewsEmpty}</span>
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

      <div className="mt-12 grid gap-6 md:grid-cols-2 md:gap-10">
        <section>
          <h2 className="text-lg font-semibold">{dict.product.description}</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{dict.product.descriptionText}</p>
          <ul className="mt-4 space-y-2 text-[12.5px] text-ink-3">
            <li className="flex items-center gap-2"><Scissors size={15} className="text-clay-deep" /> {dict.home.whyItems[1].text}</li>
            <li className="flex items-center gap-2"><Shield size={15} className="text-clay-deep" /> {dict.home.whyItems[2].text}</li>
            <li className="flex items-center gap-2"><Truck size={15} className="text-clay-deep" /> {dict.product.deliveryInfo}</li>
            <li className="flex items-center gap-2"><Clock size={15} className="text-clay-deep" /> {dict.product.productionTime}</li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">{dict.product.specs}</h2>
          <dl className="mt-2 divide-y divide-ink/8 overflow-hidden rounded-2xl border border-ink/10 bg-white/60 text-[12.5px]">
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
