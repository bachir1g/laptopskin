import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getCoveragePrices, getFinderData, getMaterials, getTemplateForModel } from "@/lib/queries";
import { materialName } from "@/lib/localize";
import { CustomEditor, type EditorModel } from "@/components/store/custom-editor";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: dict.custom.title, description: dict.custom.subtitle };
}

export default async function CustomPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ model?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const { model: initialModelSlug } = await searchParams;
  const dict = getDictionary(locale);
  const [finder, materials, coveragePrices] = await Promise.all([getFinderData(), getMaterials(), getCoveragePrices()]);

  const models: EditorModel[] = await Promise.all(
    finder.flatMap((b) =>
      b.models
        .filter((m) => m.templateId && m.coverages > 0)
        .map(async (m) => {
          const t = await getTemplateForModel(m.id);
          return {
            id: m.id,
            slug: m.slug,
            name: m.name,
            brand: b.name,
            status: m.status,
            template: t
              ? {
                  id: t.id,
                  version: t.version,
                  status: t.status,
                  source: t.source,
                  coverages: t.coverages.map((c) => ({
                    coverage: c.coverage,
                    is_available: c.isAvailable ? 1 : 0,
                    artwork_width_mm: c.artworkWidthMm,
                    artwork_height_mm: c.artworkHeightMm,
                    bleed_mm: c.bleedMm,
                    safe_margin_mm: c.safeMarginMm,
                    tolerance_mm: c.toleranceMm,
                  })),
                }
              : null,
          };
        }),
    ),
  );

  return (
    <div className="container-page py-8 md:py-12">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{dict.custom.title}</h1>
      <p className="mb-6 mt-1.5 max-w-2xl text-[13px] text-muted">{dict.custom.subtitle}</p>
      <CustomEditor
        locale={locale}
        dict={dict}
        models={models}
        materials={materials.map((m) => ({ id: m.id, name: materialName(m, locale), delta: m.priceDelta, finish: m.finish }))}
        coveragePrices={coveragePrices}
        initialModelSlug={initialModelSlug}
      />
    </div>
  );
}
