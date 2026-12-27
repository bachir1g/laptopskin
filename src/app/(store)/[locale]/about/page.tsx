import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { getStoreStats } from "@/lib/queries";
import { ContentPage } from "@/components/store/content-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDictionary(isLocale(locale) ? locale : "ar").content.aboutTitle };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const stats = await getStoreStats();
  return (
    <ContentPage locale={locale} title={dict.content.aboutTitle} lead={dict.meta.tagline}>
      <p>{dict.content.aboutText}</p>
      <div className="grid grid-cols-2 gap-2 not-prose sm:grid-cols-4">
        {[
          [stats.models, dict.home.statModels],
          [stats.designs, dict.home.statDesigns],
          [stats.wilayas, dict.home.statWilayas],
          [stats.brands, dict.nav.brands],
        ].map(([value, label]) => (
          <div key={String(label)} className="rounded-2xl border border-ink/10 bg-white/70 p-4">
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-[11px] text-muted">{label}</p>
          </div>
        ))}
      </div>
      <h2>{dict.home.whyTitle}</h2>
      <ul>
        {dict.home.whyItems.map((item, i) => (
          <li key={i}>
            <b>{item.title}</b> - {item.text}
          </li>
        ))}
      </ul>
    </ContentPage>
  );
}
