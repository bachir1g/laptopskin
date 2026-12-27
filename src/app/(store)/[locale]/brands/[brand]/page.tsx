import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getFinderData } from "@/lib/queries";
import { ArrowRight, CircleCheck, Info, AlertTriangle, Laptop } from "@/components/ui/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; brand: string }> }): Promise<Metadata> {
  const { locale, brand } = await params;
  const data = await getFinderData();
  const b = data.find((x) => x.slug === brand);
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: b ? `${b.name} · ${dict.home.brandsTitle}` : dict.home.brandsTitle };
}

export default async function BrandPage({ params }: { params: Promise<{ locale: string; brand: string }> }) {
  const { locale: raw, brand: brandSlug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const L = (p: string) => `/${locale}${p}`;
  const brand = (await getFinderData()).find((b) => b.slug === brandSlug);
  if (!brand) notFound();

  return (
    <div className="container-page py-10 md:py-14">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-[12px] text-muted">
        <Link href={L("/brands")} className="hover:text-ink">{dict.nav.brands}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{brand.name}</span>
      </nav>

      <header className="flex flex-wrap items-center gap-4">
        <span className="grid size-16 place-items-center rounded-3xl text-xl font-bold text-white" style={{ backgroundColor: brand.accent }}>
          {brand.name.slice(0, 2)}
        </span>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{brand.name}</h1>
          <p className="mt-1 text-[13px] text-muted">
            {brand.models.length} {dict.finder.modelsCount} · {brand.series.map((s) => s.name).join(" · ")}
          </p>
        </div>
      </header>

      <div className="mt-8 space-y-8">
        {brand.series.map((series) => {
          const models = brand.models.filter((m) => m.seriesId === series.id);
          if (models.length === 0) return null;
          return (
            <section key={series.id} id={series.name.toLowerCase().replace(/\s+/g, "-")}>
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.16em] text-muted">{series.name}</h2>
              <div className="grid gap-2.5 md:grid-cols-2">
                {models.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-white/70 p-4">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-[14.5px] font-semibold">
                        <Laptop size={16} />
                        {m.name}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                        {m.templateId && m.coverages > 0 ? (
                          m.templateStatus === "verified" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 font-semibold text-success">
                              <CircleCheck size={12} /> {dict.product.verified}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-warning/12 px-2 py-0.5 font-semibold text-warning">
                              <Info size={12} /> {dict.product.provisional}
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ink/8 px-2 py-0.5 font-semibold text-muted">
                            <AlertTriangle size={12} /> {dict.product.pending}
                          </span>
                        )}
                        {m.lidWidth && m.lidHeight ? <span className="text-muted">{m.lidWidth} × {m.lidHeight} mm</span> : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      {m.templateId && m.coverages > 0 ? (
                        <Link href={L(`/shop?model=${encodeURIComponent(m.slug)}`)} className="inline-flex h-9 items-center gap-1 rounded-full bg-ink px-3.5 text-[12px] font-semibold text-white">
                          {dict.common.shopNow}
                          <ArrowRight size={13} className="rtl:rotate-180" />
                        </Link>
                      ) : (
                        <Link href={L(`/support?type=model&brand=${encodeURIComponent(brand.name)}&model=${encodeURIComponent(m.name)}`)} className="inline-flex h-9 items-center rounded-full border border-ink/20 px-3.5 text-[12px] font-medium">
                          {dict.finder.verifyRequest}
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-paper-2/70 px-5 py-4">
        <p className="text-[12.5px] text-muted">{dict.finder.provisionalHint}</p>
        <Link href={L("/finder")} className="text-[12.5px] font-semibold underline underline-offset-4">
          {dict.finder.title}
        </Link>
      </div>
    </div>
  );
}
