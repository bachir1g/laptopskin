import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { SIZING_GUIDE } from "@/lib/guides";
import { ContentPage } from "@/components/store/content-page";
import { ArrowRight, Laptop } from "@/components/ui/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const loc = isLocale(locale) ? locale : "ar";
  const guide = SIZING_GUIDE[loc];
  return { title: guide.title, description: guide.lead };
}

export default async function SizingGuidePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const guide = SIZING_GUIDE[locale];

  return (
    <ContentPage locale={locale} title={guide.title} lead={guide.lead}>
      {guide.blocks.map((block, i) => (
        <section key={i}>
          <h2>{block.heading}</h2>
          <p>{block.body}</p>
          {block.bullets ? (
            <ul className="list-disc ps-5">
              {block.bullets.map((b, j) => (
                <li key={j}>{b}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink p-5 text-white">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Laptop size={17} className="text-lime" />
          {dict.finder.title}
        </p>
        <Link href={`/${locale}/finder`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-lime px-4 text-[12px] font-bold text-ink">
          {dict.home.heroCta2}
          <ArrowRight size={13} className="rtl:rotate-180" />
        </Link>
      </div>
    </ContentPage>
  );
}
