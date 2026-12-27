import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { all, getSettings } from "@/lib/db";
import { SupportForms } from "@/components/store/support-forms";
import { ChevronDown, Mail, Phone, WhatsApp } from "@/components/ui/icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: dict.support.title, description: dict.support.subtitle };
}

export default async function SupportPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string; brand?: string; model?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const { type, brand, model } = await searchParams;
  const [brands, settings] = await Promise.all([
    all<{ slug: string; name: string }>("SELECT slug, name FROM brands WHERE is_active = 1 ORDER BY sort"),
    getSettings(),
  ]);

  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{dict.support.title}</h1>
      <p className="mb-6 mt-1.5 max-w-2xl text-[13px] text-muted">{dict.support.subtitle}</p>

      <div className="grid gap-6 lg:grid-cols-[1fr_290px]">
        <div className="space-y-4">
          <SupportForms locale={locale} dict={dict} brands={brands} initial={{ type, brand, model }} />

          <details className="group rounded-2xl border border-ink/10 bg-white/60" open={type === "model"}>
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[13px] font-semibold">
              {dict.finder.howIdentify}
              <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-2 px-4 pb-4 text-[12.5px] leading-relaxed text-muted">
              <p>{dict.finder.identifyWindows}</p>
              <p>{dict.finder.identifyMac}</p>
              <p>{dict.finder.identifySticker}</p>
            </div>
          </details>
        </div>

        <aside className="space-y-3">
          <div className="rounded-2xl bg-ink p-5 text-white">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-lime">{dict.support.contactChannels}</p>
            <div className="mt-3 space-y-2 text-[13px]">
              {settings.whatsapp_number ? (
                <a href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-lime">
                  <WhatsApp size={16} /> {dict.common.whatsapp}
                </a>
              ) : (
                <p className="text-[11.5px] text-white/50">{dict.support.whatsappNote}</p>
              )}
              {settings.support_phone ? (
                <a href={`tel:${settings.support_phone}`} className="flex items-center gap-2 hover:text-lime" dir="ltr">
                  <Phone size={16} /> {settings.support_phone}
                </a>
              ) : (
                <p className="text-[11.5px] text-white/50">{dict.support.noPhoneConfigured}</p>
              )}
              {settings.support_email ? (
                <a href={`mailto:${settings.support_email}`} className="flex items-center gap-2 hover:text-lime">
                  <Mail size={16} /> {settings.support_email}
                </a>
              ) : null}
            </div>
          </div>
          <div className="rounded-2xl border border-ink/10 bg-white/60 p-4 text-[12px] leading-relaxed text-muted">
            <p className="font-semibold text-ink">{dict.track.title}</p>
            <p className="mt-1">{dict.track.subtitle}</p>
            <a href={`/${locale}/track`} className="mt-2 inline-block font-semibold text-ink underline underline-offset-4">{dict.track.cta}</a>
          </div>
        </aside>
      </div>
    </div>
  );
}
