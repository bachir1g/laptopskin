import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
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
import { localTitle, categoryLabel, materialName, materialDescription } from "@/lib/localize";
import { LaptopMockup, DesignArt } from "@/components/ui/design-visual";
import { LaptopHero } from "@/components/ui/laptop-hero";
import { ParallaxStage } from "@/components/ui/parallax-stage";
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
} from "@/components/ui/icons";

const finishBackground: Record<string, string> = {
  matte: "linear-gradient(135deg,#2A2F36,#14181D)",
  glossy: "linear-gradient(135deg,#3A4653 0%,#AEB9C4 45%,#1E2530 60%,#5C6B7A 100%)",
  carbon: "repeating-linear-gradient(45deg,#181C22 0 6px,#222831 6px 12px)",
  textured: "radial-gradient(circle at 30% 30%, #2B3138, #14181D)",
  embossed: "radial-gradient(circle at 30% 30%, #3A4149, #14181D), repeating-linear-gradient(45deg, transparent 0 4px, rgba(255,255,255,0.05) 4px 8px)",
  holographic: "linear-gradient(120deg,#FFB3D1 0%,#A8E7FF 25%,#C6F135 50%,#C7A8FF 75%,#FFD9A0 100%)",
  transparent: "linear-gradient(135deg,rgba(255,255,255,0.65),rgba(210,220,225,0.35)), repeating-linear-gradient(45deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 10px)",
};

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const L = (p: string) => `/${locale}${p}`;

  const stats = getStoreStats();
  const finder = getFinderData();
  const materials = getMaterials();
  const categoryShowcase = getCategoryShowcase();
  const reviews = getApprovedReviews(3);
  const popular = getProducts({ limit: 4, sort: "popular" });
  const newest = getProducts({ limit: 4, sort: "newest" });
  const hero = popular[0] ?? newest[0];

  const quickModels: QuickModel[] = finder.flatMap((b) =>
    b.models.filter((m) => m.templateId && m.coverages > 0).map((m) => ({ id: m.id, name: m.name, brand: b.name })),
  );
  const defaultMaterial = materials[0];
  if (!hero || !defaultMaterial) notFound();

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
  });

  const whyIcons = [Laptop, Scissors, CircleCheck, Globe, Truck];
  const heroTitle = localTitle({ titleFr: hero.titleFr, titleAr: hero.titleAr, titleEn: hero.titleEn }, locale);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 end-[-8%] size-[560px] rounded-full bg-lime/25 blur-[130px]" />
          <div className="absolute bottom-[-10%] start-[20%] size-[420px] rounded-full bg-clay/10 blur-[120px]" />
        </div>

        <div className="container-page relative grid items-center gap-10 pb-12 pt-9 md:pb-16 md:pt-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/60 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/70 backdrop-blur">
              <span className="size-1.5 rounded-full bg-lime-deep" />
              {dict.home.heroEyebrow}
            </span>
            <h1 className="mt-4 text-balance text-[clamp(2.3rem,4.8vw,4.15rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              {dict.home.heroTitle}
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">{dict.home.heroSubtitle}</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link
                href={L("/shop")}
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white shadow-[0_18px_40px_-18px_rgba(16,20,24,0.8)] transition-all hover:bg-ink-2"
              >
                {dict.home.heroCta1}
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
              </Link>
              <Link
                href={L("/finder")}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-ink/20 bg-white/50 px-6 text-sm font-semibold backdrop-blur transition-colors hover:border-ink hover:bg-white/80"
              >
                <Laptop size={17} />
                {dict.home.heroCta2}
              </Link>
            </div>
            <p className="mt-6 flex items-center gap-2 text-[12px] text-muted">
              <Shield size={15} className="text-clay-deep" />
              {dict.home.heroNote}
            </p>
          </div>

          <ParallaxStage className="relative">
            <div className="stage-grain relative overflow-hidden rounded-[32px] border border-white/10 bg-ink shadow-[0_70px_130px_-50px_rgba(16,20,24,0.75)]">
              <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(130%_100%_at_72%_18%,#26331B_0%,#12171C_52%,#07090B_100%)]" />
              <div aria-hidden="true" className="animate-glow absolute -end-16 top-6 size-72 rounded-full bg-lime/25 blur-[90px]" />
              <div aria-hidden="true" className="absolute -start-20 bottom-0 size-64 rounded-full bg-clay/15 blur-[100px]" />
              <div aria-hidden="true" className="absolute inset-x-10 top-10 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
              <div aria-hidden="true" className="parallax-layer-slow absolute -end-8 top-24 h-64 w-40 rotate-[18deg] rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-[2px]" />
              <div aria-hidden="true" className="parallax-layer-slow absolute -start-10 bottom-24 h-52 w-36 -rotate-[14deg] rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-[2px]" />

              <div className="parallax-layer relative z-10">
                <LaptopHero svg={hero.svg} alt={heroTitle} className="w-full" />
              </div>

              <div className="absolute end-4 top-4 z-20 flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/80 backdrop-blur-xl">
                <span className="size-1.5 rounded-full bg-lime" />
                300 DPI · {dict.product.coverage}
              </div>

              <div className="relative z-20 mt-2 w-full px-3 pb-3 md:absolute md:bottom-4 md:start-4 md:mt-0 md:w-[min(88%,270px)] md:p-0">
                <div className="animate-float">
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-white shadow-2xl backdrop-blur-xl">
                    <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/50">{dict.product.compatibility}</p>
                    <p className="mt-1 truncate text-[15px] font-semibold">{heroTitle}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-white/55">
                      <CircleCheck size={12} className="text-lime" />
                      {dict.product.provisional} · {dict.finder.templateVersion} v0.1
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[15px] font-bold text-lime">{formatDZD(hero.basePrice, locale)}</span>
                      <Link href={L(`/product/${hero.slug}`)} className="rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-ink transition-transform hover:scale-105">
                        {dict.common.seeMore}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ParallaxStage>
        </div>
      </section>

      {/* FINDER */}
      <section className="border-y border-ink/10 bg-paper-2/60">
        <div className="container-page py-12 md:py-16">
          <div className="mx-auto max-w-4xl">
            <SectionHead eyebrow={dict.nav.finder} title={dict.home.finderTitle} subtitle={dict.home.finderSubtitle} align="center" />
            <FinderWizard locale={locale} dict={dict} brands={finder} compact />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11.5px] font-medium text-muted">
              <span className="flex items-center gap-1.5"><Laptop size={14} /> {stats.models} {dict.home.statModels}</span>
              <span className="flex items-center gap-1.5"><Shield size={14} /> {stats.designs} {dict.home.statDesigns}</span>
              <span className="flex items-center gap-1.5"><MapPin size={14} /> {stats.wilayas} {dict.home.statWilayas}</span>
            </div>
          </div>
        </div>
      </section>

      {/* BRANDS */}
      <section className="container-page py-14 md:py-20">
        <SectionHead
          eyebrow="01"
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
                className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-ink/10 bg-white/70 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-md"
              >
                <span className="absolute end-3 top-3 size-2 rounded-full opacity-70" style={{ backgroundColor: b.accent }} />
                <span className="text-[22px] font-bold tracking-tight">{b.name}</span>
                <span className="mt-6 flex items-center justify-between text-[11px] text-muted">
                  {b.models.length} {dict.finder.modelsCount}
                  <ArrowRight size={13} className="opacity-0 transition-all group-hover:opacity-100 rtl:rotate-180" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* DESIGN COLLECTIONS */}
      <section className="border-y border-ink/10 bg-ink py-14 text-white md:py-20">
        <div className="container-page">
          <SectionHead
            dark
            eyebrow="02"
            title={dict.home.designsTitle}
            subtitle={dict.home.designsSubtitle}
            action={
              <Link href={L("/shop")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-lime underline-offset-4 hover:underline">
                {dict.common.viewAll} <ArrowRight size={15} className="rtl:rotate-180" />
              </Link>
            }
          />
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
            {categoryShowcase.map((c) => (
              <Link
                key={c.category}
                href={L(`/shop?category=${c.category}`)}
                className="group relative w-44 shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 md:w-52"
              >
                <DesignArt slug={c.slug} alt={categoryLabel(dict, c.category)} className="aspect-[4/5] transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1 p-3">
                  <span className="text-[13px] font-semibold text-white">{categoryLabel(dict, c.category)}</span>
                  <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[9.5px] font-medium text-white/80 backdrop-blur">{c.count}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="container-page py-14 md:py-20">
        <SectionHead
          eyebrow="03"
          title={dict.home.bestsellersTitle}
          subtitle={dict.home.bestsellersSubtitle}
          action={
            <Link href={L("/shop?sort=popular")} className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
              {dict.common.viewAll} <ArrowRight size={15} className="rtl:rotate-180" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {popular.map((p, i) => (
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
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-ink/10 bg-paper-2/60">
        <div className="container-page py-14 md:py-20">
          <SectionHead eyebrow="04" title={dict.home.howTitle} align="center" />
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dict.home.howSteps.map((step, i) => (
              <Reveal key={i} delay={i * 40} as="li">
                <div className="flex h-full items-start gap-4 rounded-2xl border border-ink/10 bg-white/70 p-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-lime">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold">{step.title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{step.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* CUSTOM */}
      <section className="container-page py-14 md:py-20">
        <div className="grid overflow-hidden rounded-[28px] bg-lime lg:grid-cols-2">
          <div className="flex flex-col justify-center p-7 md:p-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-lime-ink">05 · {dict.custom.title}</p>
            <h2 className="mt-2 text-balance text-2xl font-semibold tracking-tight md:text-[34px] md:leading-[1.1]">
              {dict.home.customTitle}
            </h2>
            <p className="mt-3 max-w-md text-[14px] leading-relaxed text-ink/70">{dict.home.customText}</p>
            <Link
              href={L("/custom")}
              className="mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
            >
              {dict.home.customCta}
              <ArrowRight size={16} className="rtl:rotate-180" />
            </Link>
          </div>
          <div className="relative min-h-64 overflow-hidden bg-ink p-5 md:p-7">
            <span aria-hidden="true" className="absolute -end-12 -top-12 size-44 rounded-full border border-white/10" />
            <div className="relative flex h-full flex-col justify-between gap-4">
              <DesignArt slug={hero.slug} alt="" className="h-full min-h-36 flex-1 overflow-hidden rounded-xl border border-white/10" />
              <div className="flex items-center justify-between gap-2 rounded-xl bg-white/10 p-2 backdrop-blur">
                <div className="flex items-center gap-1.5">
                  {["#C6F135", "#F4F1EA", "#D98E55", "#101418"].map((c) => (
                    <span key={c} className="size-5 rounded-full border border-white/20" style={{ backgroundColor: c }} />
                  ))}
                  <span className="ms-1 text-[11px] font-medium text-white/70">Aa</span>
                </div>
                <span className="rounded-full bg-lime px-2.5 py-1 text-[10px] font-bold text-ink">{dict.custom.preview}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="container-page pb-14 md:pb-20">
        <SectionHead
          eyebrow="06"
          title={dict.home.newTitle}
          subtitle={dict.home.newSubtitle}
          action={
            <Link href={L("/shop?sort=newest")} className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
              {dict.common.viewAll} <ArrowRight size={15} className="rtl:rotate-180" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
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
      </section>

      {/* MATERIALS */}
      <section className="border-y border-ink/10 bg-paper-2/60">
        <div className="container-page py-14 md:py-20">
          <SectionHead eyebrow="07" title={dict.home.materialTitle} subtitle={dict.home.materialSubtitle} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {materials.map((m) => (
              <div key={m.id} className="overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
                <div className="relative aspect-[16/10]">
                  <div className="absolute inset-0" style={{ background: finishBackground[m.finish] ?? finishBackground.matte }} />
                  <span className="absolute bottom-2 start-2 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur">
                    {m.finish}
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[14px] font-semibold">{materialName(m, locale)}</p>
                    <span className="text-[11px] font-semibold text-clay-deep">
                      {m.priceDelta > 0 ? `+${formatDZD(m.priceDelta, locale)}` : dict.common.inStock}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted">{materialDescription(m, locale)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY US */}
      <section className="container-page py-14 md:py-20">
        <div className="rounded-[28px] bg-ink px-6 py-10 text-white md:px-10 md:py-14">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-lime">08</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-[32px]">{dict.home.whyTitle}</h2>
          </div>
          <div className="mt-8 grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2 lg:grid-cols-5">
            {dict.home.whyItems.map((item, i) => {
              const Icon = whyIcons[i] ?? Shield;
              return (
                <div key={i} className="bg-ink p-5">
                  <Icon size={22} className="text-lime" />
                  <p className="mt-3 text-[13.5px] font-semibold">{item.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-white/55">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="container-page pb-14 md:pb-20">
        <SectionHead eyebrow="09" title={dict.home.reviewsTitle} />
        {reviews.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-ink/20 bg-white/50 px-6 py-10 text-center">
            <Quote size={26} className="text-ink/25" />
            <p className="text-sm text-muted">{dict.home.reviewsEmpty}</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-2xl border border-ink/10 bg-white/70 p-5">
                <div className="flex gap-0.5 text-clay">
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
        )}
      </section>

      {/* FAQ */}
      <section className="border-t border-ink/10 bg-paper-2/60">
        <div className="container-page py-14 md:py-20">
          <div className="mx-auto max-w-3xl">
            <SectionHead eyebrow="10" title={dict.home.faqTitle} align="center" />
            <div className="space-y-2">
              {dict.content.faq.slice(0, 6).map((item, i) => (
                <details key={i} className="group rounded-2xl border border-ink/10 bg-white/70">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[13.5px] font-semibold">
                    {item.q}
                    <ChevronDown size={17} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="px-5 pb-4 text-[12.5px] leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
            <div className="mt-5 text-center">
              <Link href={L("/faq")} className="text-[13px] font-semibold underline underline-offset-4">
                {dict.home.faqAll}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
