import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { TrackForm } from "@/components/store/track-form";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: dict.track.title, description: dict.track.subtitle };
}

export default async function TrackPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const { ref } = await searchParams;
  const dict = getDictionary(locale);

  return (
    <div className="container-page max-w-2xl py-10 md:py-14">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{dict.track.title}</h1>
      <p className="mb-6 mt-1.5 text-[13px] text-muted">{dict.track.subtitle}</p>
      <TrackForm locale={locale} dict={dict} initialRef={ref ?? ""} />
    </div>
  );
}
