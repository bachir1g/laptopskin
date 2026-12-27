import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getFinderData } from "@/lib/queries";
import { FinderWizard } from "@/components/store/finder-wizard";
import { SectionHead } from "@/components/store/section";
import { Chat, Upload, Wrench } from "@/components/ui/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: dict.finder.title, description: dict.finder.subtitle };
}

export default async function FinderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ model?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const { model } = await searchParams;
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const L = (p: string) => `/${locale}${p}`;
  const finder = await getFinderData();

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-4xl">
        <SectionHead eyebrow={dict.nav.finder} title={dict.finder.title} subtitle={dict.finder.subtitle} align="center" />
        <FinderWizard locale={locale} dict={dict} brands={finder} initialModelSlug={model} />

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <Link href={L("/support?type=model")} className="group rounded-2xl border border-ink/10 bg-white/70 p-4 transition-colors hover:border-ink/25">
            <Wrench size={20} className="text-clay-deep" />
            <p className="mt-2 text-[13px] font-semibold">{dict.finder.requestModel}</p>
            <p className="mt-0.5 text-[11.5px] text-muted">{dict.support.modelRequestText}</p>
          </Link>
          <Link href={L("/support?type=model&photos=1")} className="group rounded-2xl border border-ink/10 bg-white/70 p-4 transition-colors hover:border-ink/25">
            <Upload size={20} className="text-clay-deep" />
            <p className="mt-2 text-[13px] font-semibold">{dict.finder.uploadPhotos}</p>
            <p className="mt-0.5 text-[11.5px] text-muted">{dict.finder.identifySticker}</p>
          </Link>
          <Link href={L("/support")} className="group rounded-2xl border border-ink/10 bg-white/70 p-4 transition-colors hover:border-ink/25">
            <Chat size={20} className="text-clay-deep" />
            <p className="mt-2 text-[13px] font-semibold">{dict.finder.contactSupport}</p>
            <p className="mt-0.5 text-[11.5px] text-muted">{dict.support.replyTime}</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
