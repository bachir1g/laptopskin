"use client";

import { useCallback, useEffect, useState } from "react";
import { DesignArt, LaptopInnerMockup, LaptopMockup } from "@/components/ui/design-visual";
import { ChevronLeft, ChevronRight, Info } from "@/components/ui/icons";
import type { GalleryImage } from "@/lib/gallery";

export type { GalleryImage };

type View = "back" | "inner" | "art";

const FALLBACK_VIEWS: { key: View; labelKey: "back" | "inner" | "art" }[] = [
  { key: "back", labelKey: "back" },
  { key: "inner", labelKey: "inner" },
  { key: "art", labelKey: "art" },
];

export function ProductGallery({
  slug,
  alt,
  palette,
  labels,
  license,
  note,
  images = [],
}: {
  slug: string;
  svg?: string;
  alt: string;
  palette: string[];
  labels: { back: string; inner: string; art: string };
  license: string;
  note: string;
  images?: GalleryImage[];
}) {
  const hasPhotos = images.length > 0;
  const [index, setIndex] = useState(0);
  const [view, setView] = useState<View>("back");

  const active = hasPhotos ? Math.min(index, images.length - 1) : 0;
  const step = useCallback(
    (delta: number) => {
      if (!hasPhotos) return;
      setIndex((i) => (i + delta + images.length) % images.length);
    },
    [hasPhotos, images.length],
  );

  useEffect(() => {
    if (index > images.length - 1) setIndex(0);
  }, [images.length, index]);

  const thumbs = hasPhotos
    ? images.map((img, i) => ({
        key: `i${img.id}`,
        label: img.label,
        active: i === active,
        onSelect: () => setIndex(i),
        content: (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
        ),
      }))
    : FALLBACK_VIEWS.map((t) => ({
        key: t.key,
        label: labels[t.labelKey],
        active: view === t.key,
        onSelect: () => setView(t.key),
        content:
          t.key === "back" ? (
            <LaptopMockup slug={slug} alt="" className="h-full w-full p-1" />
          ) : t.key === "inner" ? (
            <LaptopInnerMockup slug={slug} alt="" className="h-full w-full p-1" />
          ) : (
            <DesignArt slug={slug} alt="" className="h-full w-full" />
          ),
      }));

  return (
    <div className="min-w-0">
      <div
        className="relative overflow-hidden rounded-[28px] border-[1.5px] border-ink bg-cobalt shadow-[8px_8px_0_#101418]"
        onKeyDown={(e) => {
          if (!hasPhotos) return;
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        tabIndex={hasPhotos ? 0 : undefined}
        aria-label={hasPhotos ? "Galerie produit" : undefined}
      >
        <div aria-hidden="true" className="bg-grid-light absolute inset-0 opacity-80" />
        <div aria-hidden="true" className="animate-glow absolute -end-16 top-4 size-56 rounded-full bg-lime/40 blur-[80px]" />
        <div aria-hidden="true" className="absolute -start-16 bottom-0 size-52 rounded-full bg-vermilion/40 blur-[80px]" />

        <span className="absolute start-4 top-4 z-20 -rotate-2 rounded-full border-[1.5px] border-ink bg-lime px-3 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink shadow-[3px_3px_0_#101418]">
          Lamsa Original
        </span>

        <div className="relative z-10 aspect-[5/4] w-full">
          {hasPhotos ? (
            <div className="relative flex h-full w-full items-center justify-center p-4 pb-6 pt-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={images[active].id}
                src={images[active].src}
                alt={images[active].alt || alt}
                data-morph-target={active === 0 ? slug : undefined}
                className="max-h-full max-w-full rounded-2xl border-[1.5px] border-ink object-contain shadow-[5px_5px_0_#101418]"
              />
              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Image précédente"
                    className="absolute start-2 top-1/2 z-20 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-ink bg-cream text-ink transition hover:bg-lime"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Image suivante"
                    className="absolute end-2 top-1/2 z-20 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-ink bg-cream text-ink transition hover:bg-lime"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <span className="absolute bottom-3 end-4 z-20 rounded-full border-[1.5px] border-ink bg-cream px-2.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                    {active + 1}/{images.length}
                  </span>
                </>
              ) : null}
            </div>
          ) : view === "back" ? (
            <div className="flex h-full w-full items-center justify-center p-4 pb-6 pt-8">
              <LaptopMockup slug={slug} alt={alt} className="h-full w-full" />
            </div>
          ) : view === "inner" ? (
            <div className="flex h-full w-full items-center justify-center p-4 pb-6 pt-8">
              <LaptopInnerMockup slug={slug} alt={alt} className="h-full w-full" />
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center p-5 pb-7 pt-9">
              <DesignArt
                slug={slug}
                alt={alt}
                className="aspect-[4/3] w-full overflow-hidden rounded-2xl border-[1.5px] border-ink shadow-[5px_5px_0_#101418]"
              />
            </div>
          )}
        </div>

        <div className="relative z-20 flex items-center justify-between gap-3 border-t-[1.5px] border-ink bg-cream px-4 py-3">
          <div className="flex items-center gap-1.5">
            {palette.map((c) => (
              <span key={c} className="size-5 rounded-full border-[1.5px] border-ink/25" style={{ backgroundColor: c }} />
            ))}
          </div>
          <span className="truncate font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted">{license}</span>
        </div>
      </div>

      {hasPhotos ? (
        <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
          {thumbs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={t.onSelect}
              aria-pressed={t.active}
              aria-label={t.label}
              className={`relative aspect-[4/3] w-[30%] min-w-[92px] shrink-0 overflow-hidden rounded-xl border-[1.5px] border-ink transition-all ${
                t.active ? "bg-lime shadow-[4px_4px_0_#101418]" : "bg-cream hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#101418]"
              }`}
            >
              {t.content}
              <span className="absolute inset-x-0 bottom-0 bg-cream/90 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-ink backdrop-blur-sm">
                {t.label}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {thumbs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={t.onSelect}
              aria-pressed={t.active}
              className={`group relative aspect-[4/3] overflow-hidden rounded-xl border-[1.5px] border-ink text-start transition-all ${
                t.active ? "bg-lime shadow-[4px_4px_0_#101418]" : "bg-cream hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#101418]"
              }`}
            >
              {t.content}
              <span className="absolute inset-x-0 bottom-0 bg-cream/90 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-ink backdrop-blur-sm">
                {t.label}
              </span>
            </button>
          ))}
        </div>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <Info size={13} className="mt-0.5 shrink-0" />
        {note}
      </p>
    </div>
  );
}
