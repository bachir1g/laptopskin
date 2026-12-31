import { headers } from "next/headers";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { inter, cairo } from "@/fonts";
import { isLocale, isRtl, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { PageTransition } from "@/components/store/page-transition";

export const metadata: Metadata = {
  title: { default: "Lamsa", template: "%s · Lamsa" },
  description: "Laptop skins precision-cut for your exact model.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101418",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const raw = h.get("x-locale") ?? "ar";
  const locale: Locale = isLocale(raw) ? raw : "ar";
  const dict = getDictionary(locale);
  return (
    <html
      lang={locale}
      dir={isRtl(locale) ? "rtl" : "ltr"}
      className={`${inter.variable} ${cairo.variable}`}
      suppressHydrationWarning
    >
      <body>
        <a href="#main" className="skip-link">
          {locale === "ar" ? "تخطَّ إلى المحتوى" : locale === "fr" ? "Aller au contenu" : "Skip to content"}
        </a>
        {children}
        <PageTransition />
        <span className="sr-only">{dict.meta.siteName}</span>
      </body>
    </html>
  );
}
