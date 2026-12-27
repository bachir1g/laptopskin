import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getFinderData } from "@/lib/queries";
import { ArrowRight, Laptop, MapPin, Shield } from "@/components/ui/icons";
import { SectionHead } from "@/components/store/section";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: dict.home.brandsTitle, description: dict.home.brandsSubtitle };
}

export default async function BrandsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const L = (p: string) => `/${locale}${p}`;
  const brands = await getFinderData();
  const totalModels = brands.reduce((n, b) => n + b.models.length, 0);

  return (
    <div className="container-page py-10 md:py-14">
      <SectionHead eyebrow={dict.nav.brands} title={dict.home.brandsTitle} subtitle={dict.home.brandsSubtitle} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map((b) => (
          <Link
            key={b.slug}
            href={L(`/brands/${b.slug}`)}
            className="group relative overflow-hidden rounded-3xl border border-ink/10 bg-white/70 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-lg md:p-6"
          >
            <span aria-hidden="true" className="absolute -end-8 -top-8 size-28 rounded-full opacity-[0.08] transition-transform duration-500 group-hover:scale-125" style={{ backgroundColor: b.accent }} />
            <div className="flex items-center justify-between">
              <span className="grid size-12 place-items-center rounded-2xl text-lg font-bold text-white" style={{ backgroundColor: b.accent }}>
                {b.name.slice(0, 2)}
              </span>
              <ArrowRight size={18} className="text-muted transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </div>
            <h2 className="mt-5 text-xl font-semibold tracking-tight">{b.name}</h2>
            <p className="mt-1 text-[12px] text-muted">
              {b.series.slice(0, 4).join(" · ")}
            </p>
            <p className="mt-4 flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
              <Laptop size={14} /> {b.models.length} {dict.finder.modelsCount}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-3xl bg-ink p-6 text-white md:flex-row md:items-center md:p-8">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-lime">{dict.nav.finder}</p>
          <p className="mt-1 max-w-xl text-lg font-semibold">{dict.home.finderSubtitle}</p>
        </div>
        <Link href={L("/finder")} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink">
          {dict.home.heroCta2}
          <ArrowRight size={16} className="rtl:rotate-180" />
        </Link>
      </div>

      <div className="mt-6 grid gap-3 text-[12px] text-muted sm:grid-cols-3">
        <p className="flex items-center gap-2"><Shield size={15} /> {dict.home.whyItems[0].title}</p>
        <p className="flex items-center gap-2"><MapPin size={15} /> {dict.footer.deliveryNote}</p>
        <p className="flex items-center gap-2"><Laptop size={15} /> {totalModels} {dict.finder.modelsCount}</p>
      </div>
    </div>
  );
}
