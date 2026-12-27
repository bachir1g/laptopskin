import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { all, getSettings } from "@/lib/db";
import { CheckoutForm } from "@/components/store/checkout-form";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: dict.checkout.title };
}

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const settings = await getSettings();

  const wilayaRows = await all<{
    code: number;
    name_fr: string;
    name_ar: string;
    home_fee: number | null;
    office_fee: number | null;
    eta_min: number;
    eta_max: number;
    has_home: number;
    has_office: number;
  }>("SELECT code, name_fr, name_ar, home_fee, office_fee, eta_min, eta_max, has_home, has_office FROM wilayas WHERE is_active = 1 ORDER BY code");

  const wilayas = wilayaRows.map((w) => ({
    code: w.code,
    name: locale === "ar" ? w.name_ar : w.name_fr,
    homeFee: w.home_fee,
    officeFee: w.office_fee,
    etaMin: w.eta_min,
    etaMax: w.eta_max,
    hasHome: w.has_home === 1,
    hasOffice: w.has_office === 1,
  }));

  const communes = (await all<{ wilaya_code: number; name_fr: string; name_ar: string }>(
    "SELECT wilaya_code, name_fr, name_ar FROM communes ORDER BY wilaya_code, name_fr",
  )).map((c) => ({ wilayaCode: c.wilaya_code, name: locale === "ar" ? c.name_ar : c.name_fr }));

  return (
    <div className="container-page py-8 md:py-12">
      <h1 className="mb-1 text-3xl font-semibold tracking-tight md:text-4xl">{dict.checkout.title}</h1>
      <p className="mb-6 flex items-center gap-1.5 text-[12.5px] text-muted">
        {dict.checkout.guestNote}
      </p>
      <CheckoutForm
        locale={locale}
        dict={dict}
        wilayas={wilayas}
        communes={communes}
        payments={{
          cod: settings.cod_enabled === "1",
          baridimob: !!settings.payment_baridimob,
          ccp: !!settings.payment_ccp,
        }}
      />
    </div>
  );
}
