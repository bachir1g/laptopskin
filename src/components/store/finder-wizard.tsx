"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { FinderBrand, FinderModel } from "@/lib/queries";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { Field, Select } from "@/components/ui/fields";
import { ArrowRight, Check, ChevronDown, CircleCheck, Info, Laptop, AlertTriangle, Wrench } from "@/components/ui/icons";

export function FinderWizard({
  locale,
  dict,
  brands,
  initialModelSlug,
  compact = false,
}: {
  locale: Locale;
  dict: Dictionary;
  brands: FinderBrand[];
  initialModelSlug?: string;
  compact?: boolean;
}) {
  const initial = useMemo(() => {
    if (!initialModelSlug) return null;
    for (const b of brands) {
      const m = b.models.find((x) => x.slug === initialModelSlug);
      if (m) return { brand: b, model: m };
    }
    return null;
  }, [brands, initialModelSlug]);

  const [brandId, setBrandId] = useState<number | "">(initial?.brand.id ?? "");
  const [seriesId, setSeriesId] = useState<number | "">(initial?.model.seriesId ?? "");
  const [modelId, setModelId] = useState<number | "">(initial?.model.id ?? "");

  const brand = brands.find((b) => b.id === brandId) ?? null;
  const series = brand?.series.find((s) => s.id === seriesId) ?? null;
  const models = brand
    ? brand.models.filter((m) => (seriesId ? m.seriesId === seriesId : true))
    : [];
  const model: FinderModel | null = brand?.models.find((m) => m.id === modelId) ?? null;

  const L = (p: string) => `/${locale}${p}`;

  const statusBadge = (m: FinderModel) => {
    if (m.templateId && m.coverages > 0) {
      return m.templateStatus === "verified" ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2.5 py-1 text-[11px] font-semibold text-success">
          <CircleCheck size={13} /> {dict.product.verified}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-warning/12 px-2.5 py-1 text-[11px] font-semibold text-warning">
          <Info size={13} /> {dict.product.provisional}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-ink/8 px-2.5 py-1 text-[11px] font-semibold text-muted">
        <AlertTriangle size={13} /> {dict.product.pending}
      </span>
    );
  };

  return (
    <div className={compact ? "" : "rounded-3xl border border-ink/10 bg-white/70 p-5 md:p-7"}>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label={dict.finder.brand} htmlFor="finder-brand">
          <Select
            id="finder-brand"
            value={brandId}
            onChange={(e) => {
              const v = e.target.value ? Number(e.target.value) : "";
              setBrandId(v);
              setSeriesId("");
              setModelId("");
            }}
          >
            <option value="">{dict.finder.chooseBrand}</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={dict.finder.series} htmlFor="finder-series">
          <Select
            id="finder-series"
            value={seriesId}
            disabled={!brand}
            onChange={(e) => {
              setSeriesId(e.target.value ? Number(e.target.value) : "");
              setModelId("");
            }}
          >
            <option value="">{brand ? dict.finder.chooseSeries : "—"}</option>
            {brand?.series.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={dict.finder.model} htmlFor="finder-model">
          <Select
            id="finder-model"
            value={modelId}
            disabled={!brand}
            onChange={(e) => setModelId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">{brand ? dict.finder.chooseModel : "—"}</option>
            {(series ? models : brand?.models ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {model && brand ? (
        <div className="mt-5 rounded-2xl border border-ink/10 bg-paper p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              {model.image ? (
                <span className="block size-20 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-white sm:size-24">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={model.image.thumb}
                    alt={model.image.alt || `${brand.name} ${model.name}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </span>
              ) : null}
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{dict.finder.selectedModel}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-lg font-semibold">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: brand.accent }} />
                  {brand.name} · {model.name}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {statusBadge(model)}
                  {model.templateId ? (
                    <span className="rounded-full border border-ink/15 px-2.5 py-1 text-[11px] font-medium text-muted">
                      {dict.product.coverage}: {model.coverages}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="text-end">
              {model.lidWidth && model.lidHeight ? (
                <p className="text-[12px] text-muted">
                  {dict.finder.dimensions}:{" "}
                  <b className="text-ink" dir="ltr">{model.lidWidth} × {model.lidHeight} mm</b>
                </p>
              ) : (
                <p className="flex items-center gap-1 text-[12px] text-muted">
                  <Wrench size={13} /> {dict.finder.verificationPending}
                </p>
              )}
            </div>
          </div>

          {model.templateId && model.coverages > 0 ? (
            <>
              <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
                <Info size={14} className="mt-0.5 shrink-0" />
                {model.templateStatus === "verified" ? dict.product.deliveryInfo : dict.finder.provisionalHint}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link
                  href={L(`/shop?model=${encodeURIComponent(model.slug)}`)}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-2"
                >
                  <Check size={16} />
                  {dict.finder.confirm}
                  <ArrowRight size={15} className="rtl:rotate-180" />
                </Link>
                <Link
                  href={L(`/custom?model=${encodeURIComponent(model.slug)}`)}
                  className="inline-flex h-11 items-center rounded-full border border-ink/20 px-5 text-sm font-medium transition-colors hover:border-ink"
                >
                  {dict.nav.custom}
                </Link>
              </div>
            </>
          ) : (
            <div className="mt-3">
              <p className="flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                {dict.finder.pendingHint}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={L(`/support?type=model&brand=${encodeURIComponent(brand.name)}&model=${encodeURIComponent(model.name)}`)}
                  className="inline-flex h-10 items-center rounded-full bg-ink px-4 text-[13px] font-semibold text-white"
                >
                  {dict.finder.verifyRequest}
                </Link>
                <Link
                  href={L(`/shop?model=${encodeURIComponent(model.slug)}`)}
                  className="inline-flex h-10 items-center rounded-full border border-ink/20 px-4 text-[13px] font-medium"
                >
                  {dict.finder.browseDesigns}
                </Link>
              </div>
            </div>
          )}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={L("/support?type=model")} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
          <Laptop size={15} />
          {dict.finder.notFoundTitle}
        </Link>
        <span className="text-[11.5px] text-muted">
          {brands.reduce((n, b) => n + b.models.length, 0)} {dict.finder.modelsCount} · {brands.length} {dict.finder.brand.toLowerCase()}
          {locale !== "ar" ? "s" : ""}
        </span>
      </div>

      {!compact ? (
        <details className="group mt-4 rounded-2xl border border-ink/10 bg-paper-2/60">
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
      ) : null}
    </div>
  );
}
