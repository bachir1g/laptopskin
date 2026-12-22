import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { ContentPage } from "@/components/store/content-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDictionary(isLocale(locale) ? locale : "ar").content.shippingTitle };
}

export default async function ShippingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  return (
    <ContentPage locale={locale} title={dict.content.shippingTitle} lead={dict.footer.deliveryNote}>
      <p>{dict.content.shippingText}</p>
      <h2>{dict.checkout.deliveryMethod}</h2>
      <p>{dict.checkout.home} · {dict.checkout.office}</p>
      <p>{dict.product.productionTime}</p>
    </ContentPage>
  );
}
