import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n/config";
import { INSTALL_GUIDE } from "@/lib/guides";
import { ContentPage } from "@/components/store/content-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const loc = isLocale(locale) ? locale : "ar";
  const guide = INSTALL_GUIDE[loc];
  return { title: guide.title, description: guide.lead };
}

export default async function InstallationGuidePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const guide = INSTALL_GUIDE[locale];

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
    </ContentPage>
  );
}
