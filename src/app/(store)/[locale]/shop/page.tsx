import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getCatalog, getCategoryCounts, getFinderData, getMaterials, getQuickModels } from "@/lib/queries";
import { getPrimaryImageMap } from "@/lib/design-images";
import { COLOR_LABELS, COLOR_SWATCH, type ColorFamily } from "@/lib/colors";
import { categoryLabel, localTitle, materialName } from "@/lib/localize";
import { ProductCard } from "@/components/store/product-card";
import { SortSelect } from "@/components/store/sort-select";
import { Filter, Info, Laptop, Search, X, AlertTriangle, ArrowRight } from "@/components/ui/icons";
import { formatDZD } from "@/lib/money";

type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: dict.catalog.title, description: dict.catalog.subtitle };
}

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SP>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const sp = await searchParams;
  const take = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const num = (v: string | undefined) => {
    if (!v) return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
  };

  const filters = {
    category: take("category"),
    color: take("color"),
    sort: take("sort"),
    q: take("q"),
    priceMin: num(take("price_min")),
    priceMax: num(take("price_max")),
    modelSlug: take("model"),
  };
  const { items, total, colors, model, modelCompatible } = await getCatalog(filters);
  const primaryImages = await getPrimaryImageMap(items.map((i) => i.slug));
  const [categories, finder, quickModels, materials] = await Promise.all([
    getCategoryCounts(),
    getFinderData(),
    getQuickModels(),
    getMaterials(),
  ]);
  const defaultMaterial = materials[0];
  const L = (p: string) => `/${locale}${p}`;

  const hrefWith = (patch: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      category: filters.category,
      color: filters.color,
      sort: filters.sort,
      q: filters.q,
      price_min: filters.priceMin?.toString(),
      price_max: filters.priceMax?.toString(),
      model: filters.modelSlug,
      ...patch,
    };
    for (const [k, v] of Object.entries(merged)) if (v) qs.set(k, v);
    const s = qs.toString();
    return `${L("/shop")}${s ? `?${s}` : ""}`;
  };

  const activeChips: { label: string; remove: string }[] = [];
  if (filters.category) activeChips.push({ label: categoryLabel(dict, filters.category), remove: hrefWith({ category: undefined }) });
  if (filters.color) activeChips.push({ label: COLOR_LABELS[filters.color as ColorFamily]?.[locale] ?? filters.color, remove: hrefWith({ color: undefined }) });
  if (filters.modelSlug) activeChips.push({ label: model ? `${model.brandName} · ${model.name}` : filters.modelSlug, remove: hrefWith({ model: undefined }) });
  if (filters.q) activeChips.push({ label: `“${filters.q}”`, remove: hrefWith({ q: undefined }) });
  if (filters.priceMin != null || filters.priceMax != null)
    activeChips.push({
      label: `${filters.priceMin ?? 0} - ${filters.priceMax ?? "∞"} DA`,
      remove: hrefWith({ price_min: undefined, price_max: undefined }),
    });

  return (
    <div className="container-page py-8 md:py-12">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2 text-vermilion">
            <span aria-hidden="true" className="inline-block h-px w-6 bg-vermilion" />
            {dict.nav.shop}
          </p>
          <h1 className="display-title mt-2 text-[clamp(2.2rem,4.4vw,3.6rem)]">{dict.catalog.title}</h1>
          <p className="mt-2 text-[13px] text-muted">{dict.catalog.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{dict.catalog.count.replace("{count}", String(total))}</span>
          <SortSelect
            value={filters.sort ?? "popular"}
            label={dict.common.sort}
            options={[
              { value: "popular", label: dict.catalog.sortPopular },
              { value: "newest", label: dict.catalog.sortNewest },
              { value: "price_asc", label: dict.catalog.sortPriceAsc },
              { value: "price_desc", label: dict.catalog.sortPriceDesc },
            ]}
          />
        </div>
      </div>

      {model ? (
        <div className={`mb-6 flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-4 ${modelCompatible ? "border-ink/10 bg-white/70" : "border-warning/30 bg-warning/5"}`}>
          <div className="flex items-start gap-3">
            <span className={`mt-0.5 grid size-9 place-items-center rounded-full ${modelCompatible ? "bg-lime/30 text-lime-ink" : "bg-warning/15 text-warning"}`}>
              {modelCompatible ? <Laptop size={17} /> : <AlertTriangle size={17} />}
            </span>
            <div>
              <p className="text-[13.5px] font-semibold">
                {dict.finder.selectedModel}: {model.brandName} · {model.name}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                {model.template ? (
                  <>
                    <span>{dict.finder.templateVersion} v{model.template.version}</span>
                    <span>·</span>
                    <span className={model.template.status === "verified" ? "text-success" : "text-warning"}>
                      {model.template.status === "verified" ? dict.product.verified : dict.product.provisional}
                    </span>
                    {model.template.lidWidth ? (
                      <>
                        <span>·</span>
                        <span>{model.template.lidWidth} × {model.template.lidHeight} mm</span>
                      </>
                    ) : null}
                  </>
                ) : (
                  <span>{dict.finder.pendingHint}</span>
                )}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {!modelCompatible ? (
              <Link href={L(`/support?type=model&brand=${encodeURIComponent(model.brandName)}&model=${encodeURIComponent(model.name)}`)} className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-[12px] font-semibold text-white">
                {dict.finder.verifyRequest}
              </Link>
            ) : null}
            <Link href={hrefWith({ model: undefined })} className="inline-flex h-9 items-center rounded-full border border-ink/20 px-3.5 text-[12px] font-medium">
              {dict.common.all}
            </Link>
          </div>
        </div>
      ) : null}

      <div className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto pb-1">
        <Link href={hrefWith({ category: undefined })} className={`shrink-0 rounded-full border-[1.5px] border-ink px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${!filters.category ? "bg-vermilion text-white" : "bg-cream hover:bg-lime"}`}>
          {dict.common.all}
        </Link>
        {categories.map((c) => (
          <Link
            key={c.category}
            href={hrefWith({ category: c.category })}
            className={`shrink-0 rounded-full border-[1.5px] border-ink px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${filters.category === c.category ? "bg-vermilion text-white" : "bg-cream hover:bg-lime"}`}
          >
            {categoryLabel(dict, c.category)} <span className="opacity-60">· {c.count}</span>
          </Link>
        ))}
      </div>

      {activeChips.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <Link key={chip.label} href={chip.remove} className="inline-flex items-center gap-1 rounded-full bg-ink/8 px-3 py-1 text-[11.5px] font-medium hover:bg-ink/15">
              {chip.label}
              <X size={12} />
            </Link>
          ))}
          <Link href={L("/shop")} className="text-[11.5px] font-semibold text-muted underline underline-offset-4 hover:text-ink">
            {dict.catalog.reset}
          </Link>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <details className="ink-card group rounded-[22px] lg:open:block" open>
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[13px] font-semibold">
              <span className="flex items-center gap-2"><Filter size={15} /> {dict.common.filters}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted lg:hidden group-open:hidden">{dict.common.apply}</span>
            </summary>
            <form action={L("/shop")} method="get" className="space-y-4 px-4 pb-4 pt-1">
              {filters.sort ? <input type="hidden" name="sort" value={filters.sort} /> : null}
              {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
              <div className="space-y-1.5">
                <label htmlFor="flt-model" className="text-[11.5px] font-medium">{dict.catalog.model}</label>
                <select id="flt-model" name="model" defaultValue={filters.modelSlug ?? ""} className="h-10 w-full rounded-xl border border-ink/15 bg-white px-2.5 text-[12.5px]">
                  <option value="">{dict.catalog.allModels}</option>
                  {finder.map((b) => (
                    <optgroup key={b.slug} label={b.name}>
                      {b.models.map((m) => (
                        <option key={m.id} value={m.slug}>{m.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="flt-category" className="text-[11.5px] font-medium">{dict.catalog.category}</label>
                <select id="flt-category" name="category" defaultValue={filters.category ?? ""} className="h-10 w-full rounded-xl border border-ink/15 bg-white px-2.5 text-[12.5px]">
                  <option value="">{dict.common.all}</option>
                  {categories.map((c) => (
                    <option key={c.category} value={c.category}>{categoryLabel(dict, c.category)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="flt-color" className="text-[11.5px] font-medium">{dict.catalog.color}</label>
                <select id="flt-color" name="color" defaultValue={filters.color ?? ""} className="h-10 w-full rounded-xl border border-ink/15 bg-white px-2.5 text-[12.5px]">
                  <option value="">{dict.common.all}</option>
                  {colors.map((c) => (
                    <option key={c.family} value={c.family}>
                      {COLOR_LABELS[c.family as ColorFamily]?.[locale] ?? c.family} ({c.count})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-medium">{dict.catalog.priceRange} (DZD)</span>
                <div className="flex items-center gap-1.5">
                  <input type="number" min={0} step={100} name="price_min" placeholder={dict.catalog.priceMin} defaultValue={filters.priceMin ?? ""} className="h-10 w-full rounded-xl border border-ink/15 bg-white px-2.5 text-[12.5px]" />
                  <span className="text-muted">-</span>
                  <input type="number" min={0} step={100} name="price_max" placeholder={dict.catalog.priceMax} defaultValue={filters.priceMax ?? ""} className="h-10 w-full rounded-xl border border-ink/15 bg-white px-2.5 text-[12.5px]" />
                </div>
              </div>
              <button type="submit" className="h-10 w-full rounded-full border-[1.5px] border-ink bg-ink text-[12.5px] font-semibold text-white transition-colors hover:bg-vermilion">
                {dict.common.apply}
              </button>
              <div className="hidden flex-wrap gap-1.5 lg:flex">
                {colors.map((c) => (
                  <Link key={c.family} href={hrefWith({ color: filters.color === c.family ? undefined : c.family })} aria-label={COLOR_LABELS[c.family as ColorFamily]?.[locale] ?? c.family} className={`size-6 rounded-full border-2 transition-transform hover:scale-110 ${filters.color === c.family ? "border-ink" : "border-white"}`} style={{ backgroundColor: COLOR_SWATCH[c.family as ColorFamily] ?? "#999" }} />
                ))}
              </div>
            </form>
          </details>

          <div className="mt-4 hidden rounded-[22px] border-[1.5px] border-ink bg-ink p-4 text-white shadow-[5px_5px_0_#D9F24A] lg:block">
            <p className="eyebrow text-lime">{dict.nav.finder}</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/70">{dict.finder.subtitle}</p>
            <Link href={L("/finder")} className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-lime px-3.5 text-[12px] font-bold text-ink">
              {dict.home.heroCta2}
              <ArrowRight size={13} className="rtl:rotate-180" />
            </Link>
          </div>
        </aside>

        <div>
          {filters.q ? (
            <p className="mb-3 flex items-center gap-1.5 text-[12.5px] text-muted">
              <Search size={14} /> {dict.common.search}: <b className="text-ink">{filters.q}</b>
            </p>
          ) : null}
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-ink/20 bg-white/50 px-6 py-16 text-center">
              <Info size={28} className="text-ink/25" />
              <p className="text-sm font-medium">{dict.catalog.noResults}</p>
              <p className="text-[12px] text-muted">{dict.catalog.noResultsHint}</p>
              <div className="mt-3 flex gap-2">
                <Link href={L("/shop")} className="rounded-full bg-ink px-4 py-2 text-[12px] font-semibold text-white">{dict.catalog.reset}</Link>
                <Link href={L("/finder")} className="rounded-full border border-ink/20 px-4 py-2 text-[12px] font-semibold">{dict.nav.finder}</Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
              {items.map((p) => (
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
                    image: primaryImages.get(p.slug) ?? null,
                  }}
                  locale={locale}
                  dict={dict}
                  models={quickModels}
                  defaultMaterialId={defaultMaterial.id}
                  defaultMaterialName={materialName(defaultMaterial, locale)}
                  categoryLabel={categoryLabel(dict, p.category)}
                />
              ))}
            </div>
          )}
          <p className="mt-8 text-[11px] text-muted">
            {dict.product.priceFrom} {formatDZD(items.length ? Math.min(...items.map((i) => i.basePrice)) : 0, locale)} · {dict.product.madeToOrder}
          </p>
        </div>
      </div>
    </div>
  );
}
