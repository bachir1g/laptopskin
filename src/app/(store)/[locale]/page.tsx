import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { CATEGORY_KEYS, isLocale, type Locale } from "@/lib/i18n/config";
import {
  getApprovedReviews,
  getCategoryShowcase,
  getFinderData,
  getMaterials,
  getProducts,
  getStoreStats,
  type ProductListItem,
} from "@/lib/queries";
import { formatDZD } from "@/lib/money";
import { getPrimaryImageMap } from "@/lib/design-images";
import { localTitle, categoryLabel, materialName, materialDescription } from "@/lib/localize";
import { DesignArt } from "@/components/ui/design-visual";
import { ParallaxStage } from "@/components/ui/parallax-stage";
import { BannerCarousel, type BannerSlide } from "@/components/store/banner-carousel";
import { SectionHead } from "@/components/store/section";
import { FinderWizard } from "@/components/store/finder-wizard";
import { ProductCard, type ProductCardData, type QuickModel } from "@/components/store/product-card";
import { Reveal } from "@/components/ui/reveal";
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Laptop,
  Quote,
  Scissors,
  Shield,
  Star,
  Truck,
  CircleCheck,
  MapPin,
  Sparkles,
} from "@/components/ui/icons";

const finishBackground: Record<string, string> = {
  matte: "linear-gradient(135deg,#2A2F36,#14181D)",
  glossy: "linear-gradient(135deg,#3A4653 0%,#AEB9C4 45%,#1E2530 60%,#5C6B7A 100%)",
  carbon: "repeating-linear-gradient(45deg,#181C22 0 6px,#222831 6px 12px)",
  textured: "radial-gradient(circle at 30% 30%, #2B3138, #14181D)",
  embossed: "radial-gradient(circle at 30% 30%, #3A4149, #14181D), repeating-linear-gradient(45deg, transparent 0 4px, rgba(255,255,255,0.05) 4px 8px)",
  holographic: "linear-gradient(120deg,#FFB3D1 0%,#A8E7FF 25%,#C6F135 50%,#C7A8FF 75%,#FFD9A0 100%)",
  transparent: "linear-gradient(135deg,rgba(255,255,255,0.65),(210,220,225,0.35)), repeating-linear-gradient(45deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 10px)",
};

const COLLECTION_ACCENTS: Record<string, string> = {
  cyber: "#18E0C0",
  anime: "#F2B8C6",
  minimal: "#E8E2D6",
  geometry: "#FF4D2E",
  gaming: "#FF2E88",
  dark: "#3B2A66",
  nature: "#3D5A45",
  luxury: "#C9A227",
  algerian: "#0E7C66",
  custom: "#C6F135",
};

/** Shown in the hero slots while the catalogue has no published designs yet. */
const EMPTY_HERO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520"><rect width="800" height="520" fill="#F6F3EC"/><g fill="none" stroke="#101418" stroke-width="6"><rect x="180" y="90" width="440" height="280" rx="18" fill="#E8E2D6"/><path d="M120 400h560l-40 40H160z" fill="#D9F24A"/></g><circle cx="400" cy="230" r="54" fill="#FF4D2E"/><path d="M370 230h60M400 200v60" stroke="#F6F3EC" stroke-width="10" stroke-linecap="round"/></svg>`;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const L = (p: string) => `/${locale}${p}`;

  const [stats, finder, materials, categoryShowcase, reviews, popular, newest, featuredRaw] = await Promise.all([
    getStoreStats(),
    getFinderData(),
    getMaterials(),
    getCategoryShowcase(),
    getApprovedReviews(3),
    getProducts({ limit: 4, sort: "popular" }),
    getProducts({ limit: 4, sort: "newest" }),
    getProducts({ limit: 8, featured: true }),
  ]);
  const featured = featuredRaw.length >= 4 ? featuredRaw : popular;
  const hero = popular[0] ?? newest[0];

  const quickModels: QuickModel[] = finder.flatMap((b) =>
    b.models.filter((m) => m.templateId && m.coverages > 0).map((m) => ({ id: m.id, name: m.name, brand: b.name })),
  );
  const defaultMaterial = materials[0];
  if (!defaultMaterial) notFound();

  const cardSlugs = [...new Set([...featured, ...popular, ...newest].map((p) => p.slug))];
  const cardImages = await getPrimaryImageMap(cardSlugs);

  const toCard = (p: ProductListItem): ProductCardData => ({
    productId: p.id,
    designId: p.designId,
    slug: p.slug,
    title: localTitle({ titleFr: p.titleFr, titleAr: p.titleAr, titleEn: p.titleEn }, locale),
    basePrice: p.basePrice,
    palette: p.palette ? JSON.parse(p.palette) : [],
    compareAt: p.compareAt,
    category: p.category,
    badge: p.badge,
    image: cardImages.get(p.slug) ?? null,
  });

  const whyIcons = [Laptop, Scissors, CircleCheck, Globe, Truck];

  const showcaseByCategory = new Map(categoryShowcase.map((c) => [c.category, c]));
  const collections = CATEGORY_KEYS.map((key) => {
    const item = showcaseByCategory.get(key);
    return {
      key,
      label: categoryLabel(dict, key),
      slug: item?.slug ?? hero?.slug,
      count: item?.count ?? 0,
      accent: COLLECTION_ACCENTS[key] ?? "#D9F24A",
      isCustom: key === "custom",
    };
  });

  const banners: BannerSlide[] = [
    {
      key: "series-films",
      title: categoryLabel(dict, "series"),
      href: L("/shop?category=series"),
      alt: dict.home.bannerAltSeriesFilms,
      image: "series-films",
      width: 2048,
      height: 682,
    },
    {
      key: "series-films-cinema",
      title: categoryLabel(dict, "series"),
      href: L("/shop?category=series"),
      alt: dict.home.bannerAltSeriesCinema,
      image: "series-films-cinema",
      width: 2048,
      height: 683,
    },
    {
      key: "anime-art",
      title: categoryLabel(dict, "anime"),
      href: L("/shop?category=anime"),
      alt: dict.home.bannerAltAnime,
      image: "anime-art",
      width: 2048,
      height: 683,
    },
    {
      key: "gaming-universe",
      title: categoryLabel(dict, "gaming"),
      href:
        (showcaseByCategory.get("gaming")?.count ?? 0) > 0
          ? L("/shop?category=gaming")
          : L("/shop?sort=popular"),
      alt: dict.home.bannerAltGaming,
      image: "gaming-universe",
      width: 2048,
      height: 683,
    },
    {
      key: "nature-paysages",
      title: categoryLabel(dict, "nature"),
      href: L("/shop?category=nature"),
      alt: dict.home.bannerAltNature,
      image: "nature-paysages",
      width: 2048,
      height: 683,
    },
  ];

  const seen = new Set<number>();
  const trending = [...featured, ...popular, ...newest].filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  }).slice(0, 8);

  const marqueeItems = [
    dict.home.heroEyebrow,
    dict.home.heroNote,
    ...dict.home.whyItems.slice(0, 3).map((w) => w.title),
  ];

  return (
    <>
      {/* HERO */}
      <section className="bg-noise relative overflow-hidden">
        <div aria-hidden="true" className="bg-grid-ink pointer-events-none absolute inset-0 opacity-70" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 end-[-6%] size-[520px] rounded-full bg-lime/35 blur-[120px]" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-[-14%] start-[8%] size-[380px] rounded-full bg-vermilion/10 blur-[110px]" />

        <div className="container-page relative grid items-center gap-12 pb-14 pt-10 md:pb-20 md:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
          <div className="relative z-10">
            <span className="sticker -rotate-1">
              <span className="size-1.5 rounded-full bg-vermilion" />
              {dict.home.heroEyebrow}
            </span>
            <h1 className="display-title mt-6 text-balance text-[clamp(2.7rem,5.6vw,5.2rem)] text-ink">
              {dict.home.heroTitle}
            </h1>
            <div className="mt-5 flex items-start gap-3">
              <span aria-hidden="true" className="mt-1 hidden h-12 w-1.5 shrink-0 bg-vermilion sm:block" />
              <p className="max-w-lg text-[15px] leading-relaxed text-muted md:text-base">{dict.home.heroSubtitle}</p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={L("/shop")}
                className="group inline-flex h-13 items-center gap-2 rounded-full border-[1.5px] border-ink bg-ink px-7 text-sm font-semibold text-white shadow-[5px_5px_0_#D9F24A] transition-all hover:-translate-y-0.5 hover:bg-vermilion hover:shadow-[7px_7px_0_#101418]"
              >
                {dict.home.heroCta1}
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
              </Link>
              <Link
                href={L("/finder")}
                className="inline-flex h-13 items-center gap-2 rounded-full border-[1.5px] border-ink bg-cream px-7 text-sm font-semibold text-ink transition-all hover:-translate-y-0.5 hover:bg-lime"
              >
                <Laptop size={17} />
                {dict.home.heroCta2}
              </Link>
            </div>
            <p className="mt-6 flex items-center gap-2 text-[12px] text-muted">
              <Shield size={15} className="text-vermilion" />
              {dict.home.heroNote}
            </p>

            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-3 border-t-[1.5px] border-ink/15 pt-5">
              {[
                { value: stats.models, label: dict.home.statModels },
                { value: stats.designs, label: dict.home.statDesigns },
                { value: stats.wilayas, label: dict.home.statWilayas },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="display-title text-[28px] leading-none text-ink">{s.value}</dt>
                  <dd className="mt-1.5 text-[11px] leading-snug text-muted">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <ParallaxStage className="relative">
            <div aria-hidden="true" className="absolute inset-4 rotate-[3deg] rounded-[34px] border-[1.5px] border-ink bg-vermilion shadow-[10px_10px_0_#101418]" />
            <div className="relative overflow-hidden rounded-[34px] border-[1.5px] border-ink bg-ink shadow-[10px_10px_0_#101418]">
              <div className="parallax-layer relative aspect-[4/5] w-full lg:scale-[1.06]">
                <picture>
                  <source
                    type="image/avif"
                    srcSet="/images/hero/crimson-cyber-samurai-540.avif 540w, /images/hero/crimson-cyber-samurai-768.avif 768w, /images/hero/crimson-cyber-samurai-1086.avif 1086w"
                    sizes="(min-width: 1024px) 46vw, 92vw"
                  />
                  <img
                    src="/images/hero/crimson-cyber-samurai-1086.webp"
                    srcSet="/images/hero/crimson-cyber-samurai-540.webp 540w, /images/hero/crimson-cyber-samurai-768.webp 768w, /images/hero/crimson-cyber-samurai-1086.webp 1086w"
                    sizes="(min-width: 1024px) 46vw, 92vw"
                    alt={dict.home.heroVisualAlt}
                    width={1086}
                    height={1448}
                    fetchPriority="high"
                    decoding="async"
                    className="absolute inset-0 size-full object-cover"
                  />
                </picture>
              </div>

              <div className="absolute end-4 top-4 z-20 flex rotate-2 items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-cream px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink shadow-[3px_3px_0_#101418]">
                <span className="size-1.5 rounded-full bg-vermilion" />
                300 DPI
              </div>

              <div className="absolute start-4 top-4 z-20 hidden -rotate-3 items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-lime px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink shadow-[3px_3px_0_#101418] sm:flex">
                <Sparkles size={12} />
                {stats.designs} {dict.home.statDesigns}
              </div>
            </div>
          </ParallaxStage>
        </div>

        {/* marquee band */}
        <div className="relative overflow-hidden border-y-[1.5px] border-ink bg-ink py-3 text-cream">
          <div className="flex w-max animate-marquee-slow items-center gap-8 whitespace-nowrap pe-8 font-mono text-[11px] font-bold uppercase tracking-[0.18em] hover:[animation-play-state:paused] motion-reduce:animate-none">
            {[...marqueeItems, ...marqueeItems, ...marqueeItems, ...marqueeItems].map((item, i) => (
              <span key={i} className="flex items-center gap-8">
                {item}
                <span className="size-2 rotate-45 bg-lime" aria-hidden="true" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED COLLECTION BANNERS */}
      <section className="container-page pt-8 md:pt-12">
        <BannerCarousel
          banners={banners}
          label={dict.home.bannersLabel}
          prevLabel={dict.home.bannerPrev}
          nextLabel={dict.home.bannerNext}
        />
      </section>

      {/* COLLECTIONS */}
      <section className="container-page py-16 md:py-24">
        <SectionHead
          eyebrow={`01 — ${dict.home.eyebrows.collections}`}
          title={dict.home.collectionsTitle}
          subtitle={dict.home.collectionsSubtitle}
          action={
            <Link
              href={L("/shop")}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-cream px-4 text-[13px] font-semibold transition-colors hover:bg-lime"
            >
              {dict.common.viewAll} <ArrowRight size={15} className="rtl:rotate-180" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {collections.map((c, i) => (
            <Reveal
              key={c.key}
              delay={i * 30}
              className={i < 2 ? "col-span-2" : "col-span-1"}
            >
              <Link
                href={c.isCustom ? L("/custom") : L(`/shop?category=${c.key}`)}
                className="ink-card ink-card-hover group relative block h-full overflow-hidden rounded-[22px]"
              >
                <div className={`relative ${i < 2 ? "aspect-[16/10] md:aspect-[16/9]" : "aspect-[4/5]"}`}>
                  <DesignArt
                    slug={c.slug}
                    svg={c.slug ? undefined : EMPTY_HERO_SVG}
                    alt={c.label}
                    className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                  />
                  <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                  {c.isCustom ? <span aria-hidden="true" className="absolute inset-0 bg-cobalt/55 mix-blend-multiply" /> : null}

                  <span className="absolute start-3 top-3 flex items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-cream px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink">
                    <span className="size-2 rounded-sm" style={{ backgroundColor: c.accent }} />
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5 md:p-4">
                    <div className="min-w-0">
                      <p className={`display-title text-white ${i < 2 ? "text-[24px] md:text-[32px]" : "text-[18px] md:text-[20px]"}`}>
                        {c.label}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/65">
                        {c.isCustom ? dict.custom.title : `${c.count} ${dict.home.statDesigns}`}
                      </p>
                    </div>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-lime text-ink transition-transform group-hover:rotate-[-45deg] rtl:group-hover:rotate-45">
                      <ArrowRight size={16} className="rtl:rotate-180" />
                    </span>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* TRENDING ARTWORK */}
      {trending.length > 0 && (
      <section className="overflow-hidden border-y-[1.5px] border-ink bg-ink py-14 text-white md:py-20">
        <div className="container-page">
          <SectionHead
            dark
            eyebrow={`02 — ${dict.home.eyebrows.trending}`}
            title={dict.home.trendingTitle}
            subtitle={dict.home.trendingSubtitle}
            action={
              <Link
                href={L("/shop?sort=popular")}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border-[1.5px] border-lime px-4 text-[13px] font-semibold text-lime transition-colors hover:bg-lime hover:text-ink"
              >
                {dict.common.viewAll} <ArrowRight size={15} className="rtl:rotate-180" />
              </Link>
            }
          />
        </div>
        <div className="flex w-max animate-marquee-slow gap-4 pe-4 hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[...trending, ...trending].map((p, i) => {
            const title = localTitle({ titleFr: p.titleFr, titleAr: p.titleAr, titleEn: p.titleEn }, locale);
            return (
              <Link
                key={`${p.id}-${i}`}
                href={L(`/product/${p.slug}`)}
                className="group w-52 shrink-0 overflow-hidden rounded-2xl border-[1.5px] border-white/15 bg-ink-2 transition-colors hover:border-lime md:w-64"
              >
                <DesignArt slug={p.slug} alt={title} className="aspect-[4/3] transition-transform duration-500 group-hover:scale-105" />
                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <span className="display-title truncate text-[16px] text-white">{title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-lime">{formatDZD(p.basePrice, locale)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
      )}

      {/* HOUSE SELECTION */}
      <section className="container-page py-16 md:py-24">
        <SectionHead
          eyebrow={`03 — ${dict.home.eyebrows.atelier}`}
          title={dict.home.featuredTitle}
          subtitle={dict.home.featuredSubtitle}
          action={
            <Link href={L("/shop?sort=popular")} className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
              {dict.common.viewAll} <ArrowRight size={15} className="rtl:rotate-180" />
            </Link>
          }
        />
        {featured.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-ink/20 bg-white/60 px-6 py-10 text-center text-[13px] text-muted">
            {dict.catalog.noResults} — {dict.catalog.noResultsHint}
          </p>
        ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {featured.slice(0, 8).map((p, i) => (
            <Reveal key={p.id} delay={i * 35}>
              <ProductCard
                product={toCard(p)}
                locale={locale}
                dict={dict}
                models={quickModels}
                defaultMaterialId={defaultMaterial.id}
                defaultMaterialName={materialName(defaultMaterial, locale)}
                categoryLabel={categoryLabel(dict, p.category)}
              />
            </Reveal>
          ))}
        </div>
        )}
      </section>

      {/* NEW ARRIVALS */}
      <section className="border-y-[1.5px] border-ink bg-paper-2/70">
        <div className="container-page py-16 md:py-24">
          <SectionHead
            eyebrow={`04 — ${dict.home.eyebrows.fresh}`}
            title={dict.home.newTitle}
            subtitle={dict.home.newSubtitle}
            action={
              <Link href={L("/shop?sort=newest")} className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
                {dict.common.viewAll} <ArrowRight size={15} className="rtl:rotate-180" />
              </Link>
            }
          />
          {newest.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ink/20 bg-white/60 px-6 py-10 text-center text-[13px] text-muted">
              {dict.catalog.noResults} — {dict.catalog.noResultsHint}
            </p>
          ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
            {newest.map((p, i) => (
              <Reveal key={p.id} delay={i * 40}>
                <ProductCard
                  product={toCard(p)}
                  locale={locale}
                  dict={dict}
                  models={quickModels}
                  defaultMaterialId={defaultMaterial.id}
                  defaultMaterialName={materialName(defaultMaterial, locale)}
                  categoryLabel={categoryLabel(dict, p.category)}
                />
              </Reveal>
            ))}
          </div>
          )}
        </div>
      </section>

      {/* CUSTOM STUDIO */}
      <section className="container-page py-16 md:py-24">
        <div className="ink-card relative grid overflow-hidden rounded-[30px] !bg-cobalt text-white lg:grid-cols-[1.05fr_0.95fr]">
          <div aria-hidden="true" className="bg-grid-light pointer-events-none absolute inset-0 opacity-70" />
          <div aria-hidden="true" className="pointer-events-none absolute -start-16 -top-16 size-64 rounded-full bg-lime/30 blur-[90px]" />
          <div className="relative flex flex-col justify-center p-7 md:p-12">
            <p className="eyebrow text-lime">05 — {dict.home.customEyebrow}</p>
            <h2 className="display-title mt-3 text-balance text-[clamp(2rem,3.8vw,3.4rem)] text-white">{dict.home.customTitle}</h2>
            <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-white/75">{dict.home.customText}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={L("/custom")}
                className="group inline-flex h-12 items-center gap-2 rounded-full border-[1.5px] border-ink bg-lime px-6 text-sm font-bold text-ink shadow-[4px_4px_0_#101418] transition-all hover:-translate-y-0.5 hover:bg-cream"
              >
                {dict.home.customCta}
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
              </Link>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/60">SVG · PNG · JPG</span>
            </div>
          </div>
          <div className="relative min-h-72 p-5 md:p-8">
            <div className="relative flex h-full flex-col justify-between gap-4 rounded-[22px] border-[1.5px] border-ink bg-cream p-4 text-ink shadow-[6px_6px_0_#101418]">
              <DesignArt
                slug={hero?.slug}
                svg={hero ? undefined : EMPTY_HERO_SVG}
                alt=""
                className="min-h-40 flex-1 overflow-hidden rounded-xl border-[1.5px] border-ink"
              />
              <div className="flex items-center justify-between gap-2 rounded-xl border-[1.5px] border-ink bg-paper px-3 py-2">
                <div className="flex items-center gap-1.5">
                  {["#C6F135", "#FF4D2E", "#2D5BFF", "#101418"].map((c) => (
                    <span key={c} className="size-5 rounded-full border border-ink/30" style={{ backgroundColor: c }} />
                  ))}
                  <span className="ms-1 font-display text-[15px]">Aa</span>
                </div>
                <span className="rounded-full border border-ink bg-lime px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em]">
                  {dict.custom.preview}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINDER */}
      <section className="border-y-[1.5px] border-ink bg-paper-2/70">
        <div className="container-page py-16 md:py-24">
          <div className="mx-auto max-w-4xl">
            <SectionHead
              eyebrow={`06 — ${dict.home.eyebrows.finder}`}
              title={dict.home.finderTitle}
              subtitle={dict.home.finderSubtitle}
              align="center"
            />
            <div className="ink-card rounded-[26px] p-4 md:p-6">
              <FinderWizard locale={locale} dict={dict} brands={finder} compact />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11.5px] font-medium text-muted">
              <span className="flex items-center gap-1.5"><Laptop size={14} /> {stats.models} {dict.home.statModels}</span>
              <span className="flex items-center gap-1.5"><Shield size={14} /> {stats.designs} {dict.home.statDesigns}</span>
              <span className="flex items-center gap-1.5"><MapPin size={14} /> {stats.wilayas} {dict.home.statWilayas}</span>
            </div>

            <div className="mt-8 grid items-center gap-4 rounded-[22px] border-[1.5px] border-ink bg-cream p-5 md:grid-cols-[1fr_auto] md:p-6">
              <div>
                <p className="eyebrow text-vermilion">{dict.home.measureTitle}</p>
                <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted">{dict.home.measureText}</p>
              </div>
              <Link
                href={L("/sizing")}
                className="inline-flex h-11 w-fit items-center gap-2 rounded-full border-[1.5px] border-ink bg-ink px-5 text-[13px] font-semibold text-white transition-colors hover:bg-vermilion"
              >
                {dict.home.measureCta}
                <ArrowRight size={15} className="rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* BRANDS */}
      <section className="container-page py-14 md:py-20">
        <SectionHead
          eyebrow={`07 — ${dict.home.eyebrows.brands}`}
          title={dict.home.brandsTitle}
          subtitle={dict.home.brandsSubtitle}
          action={
            <Link href={L("/brands")} className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
              {dict.common.viewAll} <ArrowRight size={15} className="rtl:rotate-180" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {finder.map((b, i) => (
            <Reveal key={b.slug} delay={i * 35}>
              <Link
                href={L(`/brands/${b.slug}`)}
                className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border-[1.5px] border-ink bg-cream p-4 transition-all duration-300 hover:-translate-y-1 hover:bg-lime hover:shadow-[5px_5px_0_#101418]"
              >
                <span className="absolute end-3 top-3 size-2.5 rotate-45" style={{ backgroundColor: b.accent }} />
                <span className="display-title text-[26px] leading-none">{b.name}</span>
                <span className="mt-7 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-muted group-hover:text-ink">
                  {b.models.length} {dict.finder.modelsCount}
                  <ArrowRight size={13} className="opacity-0 transition-all group-hover:opacity-100 rtl:rotate-180" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* MATERIALS */}
      <section className="border-y-[1.5px] border-ink bg-paper-2/70">
        <div className="container-page py-16 md:py-24">
          <SectionHead eyebrow={`08 — ${dict.home.eyebrows.finishes}`} title={dict.home.materialTitle} subtitle={dict.home.materialSubtitle} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {materials.map((m, i) => (
              <Reveal key={m.id} delay={i * 35}>
                <div className="ink-card ink-card-hover h-full overflow-hidden rounded-[22px]">
                  <div className="relative aspect-[16/10] border-b-[1.5px] border-ink">
                    <div className="absolute inset-0" style={{ background: finishBackground[m.finish] ?? finishBackground.matte }} />
                    <span className="absolute bottom-2 start-2 rounded-full border border-ink bg-cream px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink">
                      {m.finish}
                    </span>
                    <span className="absolute end-2 top-2 font-mono text-[10px] font-bold text-white/70">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="display-title text-[19px] leading-tight">{materialName(m, locale)}</p>
                      <span className="shrink-0 font-mono text-[10.5px] font-bold text-vermilion">
                        {m.priceDelta > 0 ? `+${formatDZD(m.priceDelta, locale)}` : dict.common.inStock}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-muted">{materialDescription(m, locale)}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* WHY US */}
      <section className="container-page py-16 md:py-24">
        <div className="bg-noise relative overflow-hidden rounded-[30px] border-[1.5px] border-ink bg-ink px-6 py-10 text-white shadow-[8px_8px_0_#D9F24A] md:px-10 md:py-14">
          <div aria-hidden="true" className="bg-grid-light pointer-events-none absolute inset-0 opacity-60" />
          <div aria-hidden="true" className="pointer-events-none absolute -end-16 -top-16 size-64 rounded-full bg-vermilion/25 blur-[90px]" />
          <div className="relative max-w-2xl">
            <p className="eyebrow text-lime">09 — {dict.home.eyebrows.lamsa}</p>
            <h2 className="display-title mt-3 text-[clamp(2rem,3.6vw,3.2rem)] text-white">{dict.home.whyTitle}</h2>
            <p className="mt-3 max-w-xl text-sm text-white/60">{dict.home.whySubtitle}</p>
          </div>
          <div className="relative mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {dict.home.whyItems.map((item, i) => {
              const Icon = whyIcons[i] ?? Shield;
              return (
                <div key={i} className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 transition-colors hover:border-lime/60 hover:bg-white/[0.07]">
                  <div className="flex items-center justify-between">
                    <Icon size={22} className="text-lime" />
                    <span className="font-mono text-[10px] text-white/35">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <p className="mt-4 text-[13.5px] font-semibold text-white">{item.title}</p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/55">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y-[1.5px] border-ink bg-lime bg-stripes">
        <div className="container-page py-16 md:py-24">
          <SectionHead eyebrow={`10 — ${dict.home.eyebrows.process}`} title={dict.home.howTitle} align="center" />
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dict.home.howSteps.map((step, i) => (
              <Reveal key={i} delay={i * 40} as="li">
                <div className="ink-card flex h-full items-start gap-4 rounded-[22px] p-5">
                  <span className="display-title grid size-12 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-ink text-[18px] text-lime">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="display-title text-[20px] leading-tight">{step.title}</p>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{step.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page py-16 md:py-24">
        <div className="mx-auto max-w-3xl">
          <SectionHead eyebrow={`11 — ${dict.home.eyebrows.faq}`} title={dict.home.faqTitle} align="center" />
          <div className="space-y-2.5">
            {dict.content.faq.slice(0, 6).map((item, i) => (
              <details key={i} className="group rounded-2xl border-[1.5px] border-ink bg-cream transition-colors open:bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[13.5px] font-semibold">
                  {item.q}
                  <ChevronDown size={17} className="shrink-0 text-vermilion transition-transform group-open:rotate-180" />
                </summary>
                <p className="px-5 pb-4 text-[12.5px] leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link
              href={L("/faq")}
              className="inline-flex h-10 items-center gap-2 rounded-full border-[1.5px] border-ink bg-cream px-5 text-[13px] font-semibold transition-colors hover:bg-lime"
            >
              {dict.home.faqAll}
              <ArrowRight size={14} className="rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </section>

      {/* REVIEWS (only when real approved reviews exist) */}
      {reviews.length > 0 ? (
        <section className="container-page pb-16 md:pb-24">
          <SectionHead eyebrow={`12 — ${dict.home.eyebrows.reviews}`} title={dict.home.reviewsTitle} />
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="ink-card rounded-[22px] p-5">
                <div className="flex gap-0.5 text-vermilion">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} fill={i < r.rating ? "currentColor" : "none"} className={i < r.rating ? "" : "opacity-30"} />
                  ))}
                </div>
                <blockquote className="mt-3 text-[13px] leading-relaxed text-ink-3">“{r.body}”</blockquote>
                <figcaption className="mt-3 text-[11.5px] font-medium text-muted">
                  {r.author}
                  {r.designTitle ? ` · ${r.designTitle}` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
