import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { all, getSettings } from "@/lib/db";
import { CATEGORY_COLORS } from "@/lib/categories";
import { StoreProviders } from "@/components/store/providers";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { CartDrawer } from "@/components/store/cart-drawer";
import { ContactWidget, MobileTabBar } from "@/components/store/contact-widget";
import { PageTransition } from "@/components/store/page-transition";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const loc: Locale = isLocale(locale) ? locale : "ar";
  const dict = getDictionary(loc);
  return {
    title: { default: `${dict.meta.siteName} · ${dict.meta.tagline}`, template: `%s · ${dict.meta.siteName}` },
    description: dict.meta.description,
    alternates: {
      canonical: `/${loc}`,
      languages: { ar: "/ar", fr: "/fr", en: "/en" },
    },
    openGraph: {
      title: `${dict.meta.siteName} · ${dict.meta.tagline}`,
      description: dict.meta.description,
      locale: loc,
      type: "website",
    },
  };
}

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const [settings, brandRows, seriesRows, announcementRows, categoryRows] = await Promise.all([
    getSettings(),
    all<{ id: number; slug: string; name: string; accent: string | null; models: number }>(
      `SELECT b.id, b.slug, b.name, b.accent, COUNT(m.id) AS models
       FROM brands b
       LEFT JOIN laptop_models m ON m.brand_id = b.id AND m.is_active = 1
       WHERE b.is_active = 1
       GROUP BY b.id ORDER BY b.sort`,
    ),
    all<{ brand_id: number; name: string }>("SELECT brand_id, name FROM laptop_series ORDER BY sort"),
    all<{ message_fr: string; message_ar: string; message_en: string | null }>(
      "SELECT message_fr, message_ar, message_en FROM announcements WHERE is_active = 1 ORDER BY sort",
    ),
    all<{ category: string; count: number }>(
      "SELECT category, COUNT(*) AS count FROM designs WHERE is_active = 1 GROUP BY category ORDER BY category",
    ),
  ]);
  const brands = brandRows.map((b) => ({
    slug: b.slug,
    name: b.name,
    accent: b.accent ?? "#101418",
    models: b.models,
    series: seriesRows.filter((s) => s.brand_id === b.id).map((s) => s.name),
  }));

  const announcements = announcementRows.map((a) =>
    locale === "ar" ? a.message_ar : locale === "fr" ? a.message_fr : (a.message_en || a.message_fr),
  );

  const catLabels = dict.categories as Record<string, string>;
  const categories = categoryRows.map((c) => ({
    key: c.category,
    label: catLabels[c.category] ?? c.category,
    color: CATEGORY_COLORS[c.category] ?? "#999999",
  }));
  categories.push({ key: "custom", label: catLabels.custom ?? "Custom", color: CATEGORY_COLORS.custom });

  const footerSettings = {
    whatsapp_number: settings.whatsapp_number ?? "",
    support_phone: settings.support_phone ?? "",
    support_email: settings.support_email ?? "",
    instagram_url: settings.instagram_url ?? "",
    facebook_url: settings.facebook_url ?? "",
    payment_baridimob: settings.payment_baridimob ?? "",
    payment_ccp: settings.payment_ccp ?? "",
    cod_enabled: settings.cod_enabled ?? "1",
    company_city: settings.company_city ?? "",
    company_country: settings.company_country ?? "Algérie",
  };

  return (
    <StoreProviders>
      <div className="flex min-h-dvh flex-col">
        <Header
          locale={locale}
          dict={dict}
          brands={brands}
          categories={categories}
          announcements={announcements}
        />
        <main id="main" className="flex-1 pb-16 md:pb-0">
          {children}
        </main>
        <Footer locale={locale} dict={dict} settings={footerSettings} brands={brands} categories={categories} />
        <CartDrawer locale={locale} dict={dict} />
        <ContactWidget
          locale={locale}
          dict={dict}
          whatsapp={footerSettings.whatsapp_number}
          phone={footerSettings.support_phone}
        />
        <MobileTabBar locale={locale} dict={dict} />
      </div>
      <PageTransition />
    </StoreProviders>
  );
}

export const dynamic = "force-dynamic";
