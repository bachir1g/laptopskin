"use client";

import { useEffect, useMemo, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatDZD } from "@/lib/money";
import { buildPrintSpec, COVERAGE_LABELS, type TemplateCoverage } from "@/lib/print";
import { useCart, useToast } from "./providers";
import { Bag, Check, Info, Ruler } from "@/components/ui/icons";

export type PanelCoverage = {
  coverage: string;
  is_available: number;
  artwork_width_mm: number | null;
  artwork_height_mm: number | null;
  bleed_mm: number;
  safe_margin_mm: number;
  tolerance_mm: number;
};

export type PanelModelImage = { src: string; thumb: string; alt: string };

export type PanelModel = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  status: string;
  images?: PanelModelImage[];
  template: {
    id: number;
    version: string;
    status: string;
    source: string | null;
    coverages: PanelCoverage[];
  } | null;
};

export type PanelMaterial = { id: number; name: string; delta: number; finish: string };

export type PanelProduct = {
  productId: number;
  designId: number;
  slug: string;
  title: string;
  svg: string;
  basePrice: number;
};

export function PurchasePanel({
  locale,
  dict,
  product,
  models,
  materials,
  coveragePrices,
  initialModelSlug,
}: {
  locale: Locale;
  dict: Dictionary;
  product: PanelProduct;
  models: PanelModel[];
  materials: PanelMaterial[];
  coveragePrices: Record<string, number>;
  initialModelSlug?: string;
}) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const initialModel = (initialModelSlug ? models.find((m) => m.slug === initialModelSlug) : undefined) ?? models[0];
  const [modelId, setModelId] = useState<number | "">(initialModel?.id ?? "");
  const [coverage, setCoverage] = useState<string>("top_lid");
  const [materialId, setMaterialId] = useState<number>(materials[0]?.id ?? 0);
  const [customText, setCustomText] = useState("");
  const [error, setError] = useState("");
  const [imageIdx, setImageIdx] = useState(0);

  const model = models.find((m) => m.id === modelId) ?? null;
  const modelImages = model?.images ?? [];
  const activeImage = modelImages[Math.min(imageIdx, modelImages.length - 1)] ?? null;

  useEffect(() => {
    setImageIdx(0);
  }, [modelId]);
  const availableCoverages = useMemo(
    () =>
      (model?.template?.coverages ?? []).filter(
        (c) => c.is_available === 1 && c.artwork_width_mm != null && c.artwork_height_mm != null,
      ),
    [model],
  );
  const activeCoverageKey = availableCoverages.some((c) => c.coverage === coverage)
    ? coverage
    : (availableCoverages[0]?.coverage ?? "");
  const coverageRow = availableCoverages.find((c) => c.coverage === activeCoverageKey) ?? null;
  const material = materials.find((m) => m.id === materialId) ?? materials[0];

  const unitPrice = product.basePrice + (coveragePrices[activeCoverageKey] ?? 0) + (material?.delta ?? 0);

  const spec = useMemo(() => {
    if (!model?.template || !coverageRow) return null;
    return buildPrintSpec({
      templateId: model.template.id,
      templateVersion: model.template.version,
      templateStatus: model.template.status,
      templateSource: model.template.source,
      coverage: coverageRow as TemplateCoverage,
      materialName: material?.name ?? "",
      finish: material?.finish ?? "",
    });
  }, [model, coverageRow, material]);

  const covLabel = (key: string) => {
    const l = COVERAGE_LABELS[key];
    return l ? l[locale] : key;
  };

  const add = () => {
    if (!model || !coverageRow || !material) {
      setError(dict.product.selectModelFirst);
      return;
    }
    setError("");
    addItem({
      key: crypto.randomUUID(),
      kind: "product",
      productId: product.productId,
      designId: product.designId,
      slug: product.slug,
      title: product.title,
      svg: product.svg,
      modelId: model.id,
      modelLabel: `${model.brand} · ${model.name}`,
      coverage: activeCoverageKey as never,
      materialId: material.id,
      materialName: material.name,
      unitPrice,
      quantity: 1,
      customText: customText.trim() || undefined,
    });
    toast(dict.product.addedToCart, "success");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-ink/10 bg-white/70 p-4 md:p-5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="pp-model" className="text-[13px] font-semibold">{dict.product.chooseModel}</label>
          <span className="text-[10.5px] text-muted">{dict.product.chooseModelHint}</span>
        </div>
        <select
          id="pp-model"
          value={modelId}
          onChange={(e) => setModelId(e.target.value ? Number(e.target.value) : "")}
          className="mt-2 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm"
        >
          {models.map((m) => (
            <option key={m.id} value={m.id}>{m.brand} · {m.name}</option>
          ))}
        </select>
        {model ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
            <span className={`rounded-full px-2 py-0.5 font-semibold ${model.template?.status === "verified" ? "bg-success/12 text-success" : "bg-warning/12 text-warning"}`}>
              {model.template?.status === "verified" ? dict.product.verified : dict.product.provisional}
            </span>
            {model.template ? <span className="text-muted">{dict.product.templateVersion} v{model.template.version}</span> : null}
          </div>
        ) : null}

        {activeImage ? (
          <div className="mt-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{dict.product.modelPhotos}</p>
            <div className="mt-1.5 overflow-hidden rounded-xl border border-ink/10 bg-ink/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeImage.src}
                alt={activeImage.alt || `${model?.brand} ${model?.name}`}
                className="aspect-[16/10] w-full object-cover"
                loading="lazy"
              />
            </div>
            {modelImages.length > 1 ? (
              <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-0.5">
                {modelImages.map((img, i) => (
                  <button
                    key={img.src}
                    type="button"
                    onClick={() => setImageIdx(i)}
                    aria-label={`${dict.product.modelPhotos} ${i + 1}`}
                    aria-pressed={i === Math.min(imageIdx, modelImages.length - 1)}
                    className={`size-12 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                      i === Math.min(imageIdx, modelImages.length - 1) ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4">
          <p className="text-[13px] font-semibold">{dict.product.coverage}</p>
          {availableCoverages.length === 0 ? (
            <p className="mt-1.5 flex items-start gap-1.5 rounded-xl bg-warning/8 p-3 text-[12px] text-warning">
              <Info size={14} className="mt-0.5 shrink-0" />
              {dict.product.noTemplate}
            </p>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {availableCoverages.map((c) => (
                <button
                  key={c.coverage}
                  type="button"
                  onClick={() => setCoverage(c.coverage)}
                  aria-pressed={activeCoverageKey === c.coverage}
                  className={`flex items-center justify-between gap-1 rounded-xl border px-3 py-2 text-start text-[12px] font-medium transition-colors ${
                    activeCoverageKey === c.coverage ? "border-ink bg-ink text-white" : "border-ink/15 bg-white hover:border-ink/40"
                  }`}
                >
                  {covLabel(c.coverage)}
                  {activeCoverageKey === c.coverage ? <Check size={13} /> : null}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4">
          <p className="text-[13px] font-semibold">{dict.product.material}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {materials.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMaterialId(m.id)}
                aria-pressed={material?.id === m.id}
                className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  material?.id === m.id ? "border-ink bg-ink text-white" : "border-ink/15 bg-white hover:border-ink/40"
                }`}
              >
                {m.name}
                {m.delta > 0 ? <span className="opacity-60"> +{formatDZD(m.delta, locale)}</span> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="pp-text" className="text-[13px] font-semibold">{dict.product.customText}</label>
          <input
            id="pp-text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value.slice(0, 40))}
            placeholder={dict.product.customTextPlaceholder}
            maxLength={40}
            className="mt-2 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm"
          />
          <p className="mt-1 text-[10.5px] text-muted">{customText.length}/40</p>
        </div>
      </div>

      {spec ? (
        <div className="rounded-2xl border border-ink/10 bg-paper-2/50 p-4 md:p-5">
          <p className="flex items-center gap-2 text-[13px] font-semibold">
            <Ruler size={15} className="text-clay-deep" />
            {dict.product.printSpec}
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
            <SpecDiagram
              widthMm={spec.artworkWidthMm}
              heightMm={spec.artworkHeightMm}
              finishedWidthMm={spec.finishedWidthMm}
              finishedHeightMm={spec.finishedHeightMm}
              safeMarginMm={spec.safeMarginMm}
              bleedMm={spec.bleedMm}
              svg={product.svg}
              uid={`${product.slug}-${activeCoverageKey}`}
            />
            <dl className="grid flex-1 grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
              <SpecRow label={dict.product.finishedSize} value={`${spec.finishedWidthMm} × ${spec.finishedHeightMm} mm`} />
              <SpecRow label={dict.product.artworkSize} value={`${spec.artworkWidthMm} × ${spec.artworkHeightMm} mm`} />
              <SpecRow label={dict.product.specsBleed} value={`${spec.bleedMm} mm`} />
              <SpecRow label={dict.product.specsSafe} value={`${spec.safeMarginMm} mm`} />
              <SpecRow label={dict.product.specsTolerance} value={`± ${spec.toleranceMm} mm`} />
              <SpecRow label={dict.product.specsDpi} value={`${spec.dpi} DPI`} />
              <SpecRow label={dict.product.requiredRes} value={`${spec.requiredPxWidth} × ${spec.requiredPxHeight} px`} />
              <SpecRow label={dict.product.templateVersion} value={`v${spec.templateVersion}`} />
            </dl>
          </div>
          <p className="mt-3 flex items-start gap-1.5 border-t border-ink/10 pt-2.5 text-[10.5px] leading-relaxed text-muted">
            <Info size={12} className="mt-0.5 shrink-0" />
            {spec.source ?? dict.product.noTemplate}
          </p>
        </div>
      ) : null}

      <div className="sticky bottom-16 z-10 rounded-2xl border border-ink/10 bg-paper/95 p-3 backdrop-blur md:bottom-4 md:p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10.5px] uppercase tracking-wide text-muted">{dict.common.total}</p>
            <p className="text-xl font-bold" aria-live="polite">{formatDZD(unitPrice, locale)}</p>
          </div>
          <button
            type="button"
            onClick={add}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-lime px-5 text-[13.5px] font-bold text-ink transition-transform hover:scale-[1.01] active:scale-[0.99] sm:flex-none sm:min-w-52"
          >
            <Bag size={17} />
            {dict.common.addToCart}
          </button>
        </div>
        {error ? <p className="mt-2 text-[11.5px] font-medium text-danger">{error}</p> : null}
        <p className="mt-2 text-center text-[10.5px] text-muted sm:text-start">{dict.product.deliveryInfo}</p>
      </div>
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold" dir="ltr">{value}</dd>
    </div>
  );
}

function SpecDiagram({
  widthMm,
  heightMm,
  finishedWidthMm,
  finishedHeightMm,
  safeMarginMm,
  bleedMm,
  svg,
  uid,
}: {
  widthMm: number;
  heightMm: number;
  finishedWidthMm: number;
  finishedHeightMm: number;
  safeMarginMm: number;
  bleedMm: number;
  svg: string;
  uid: string;
}) {
  const pad = 6;
  const vbW = widthMm + pad * 2;
  const vbH = heightMm + pad * 2;
  const href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return (
    <svg viewBox={`0 0 ${vbW} ${vbH}`} className="h-auto w-full max-w-40 shrink-0 rounded-lg border border-ink/10 bg-white" role="img" aria-label="Print template">
      <defs>
        <clipPath id={`clip-${uid}`}>
          <rect x={pad + bleedMm} y={pad + bleedMm} width={finishedWidthMm} height={finishedHeightMm} />
        </clipPath>
      </defs>
      <rect x={pad} y={pad} width={widthMm} height={heightMm} fill="#fff" stroke="#C9C2B4" strokeWidth={0.3} />
      <image href={href} x={pad} y={pad} width={widthMm} height={heightMm} preserveAspectRatio="xMidYMid slice" clipPath={`url(#clip-${uid})`} />
      <rect x={pad + bleedMm} y={pad + bleedMm} width={finishedWidthMm} height={finishedHeightMm} fill="none" stroke="#101418" strokeWidth={0.4} />
      <rect
        x={pad + bleedMm + safeMarginMm}
        y={pad + bleedMm + safeMarginMm}
        width={Math.max(0, finishedWidthMm - safeMarginMm * 2)}
        height={Math.max(0, finishedHeightMm - safeMarginMm * 2)}
        fill="none"
        stroke="#D98E55"
        strokeWidth={0.35}
        strokeDasharray="2 1.4"
      />
    </svg>
  );
}
