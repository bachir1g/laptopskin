import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { ContentPage } from "@/components/store/content-page";
import { ChevronDown } from "@/components/ui/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDictionary(isLocale(locale) ? locale : "ar").home.faqTitle };
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  return (
    <ContentPage locale={locale} title={dict.home.faqTitle} lead={dict.support.subtitle}>
      <div className="space-y-2">
        {dict.content.faq.map((item, i) => (
          <details key={i} className="group rounded-2xl border border-ink/10 bg-white/70">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[13.5px] font-semibold">
              {item.q}
              <ChevronDown size={17} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <p className="px-5 pb-4 text-[12.5px] leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </ContentPage>
  );
}
