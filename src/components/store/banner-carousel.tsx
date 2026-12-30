"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "@/components/ui/icons";

export type BannerSlide = {
  key: string;
  title: string;
  href: string;
  alt: string;
  image: string;
  width: number;
  height: number;
};

const WIDTHS = [640, 1080, 1600, 2048];
const SIZES = "(min-width: 1320px) 1240px, 92vw";
const AUTOPLAY_MS = 6500;

function buildSrcSet(image: string, ext: "webp" | "avif") {
  return WIDTHS.map((w) => `/images/banners/${image}-${w}.${ext} ${w}w`).join(", ");
}

export function BannerCarousel({
  banners,
  label,
  prevLabel,
  nextLabel,
}: {
  banners: BannerSlide[];
  label: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [interacted, setInteracted] = useState(false);

  const updateActive = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const start = track.getBoundingClientRect().left;
    let best = 0;
    let bestDist = Infinity;
    slideRefs.current.forEach((slide, i) => {
      if (!slide) return;
      const dist = Math.abs(slide.getBoundingClientRect().left - start);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    if (best !== activeRef.current) {
      activeRef.current = best;
      setActive(best);
    }
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      const count = banners.length;
      if (!track || count === 0) return;
      const target = ((index % count) + count) % count;
      const slide = slideRefs.current[target];
      if (!slide) return;
      const delta = slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      track.scrollTo({ left: track.scrollLeft + delta, behavior: reduce ? "auto" : "smooth" });
    },
    [banners.length],
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0.35 },
    );
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (banners.length < 2 || paused || interacted || !inView) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => goTo(activeRef.current + 1), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [banners.length, paused, interacted, inView, goTo]);

  const step = (dir: 1 | -1) => {
    setInteracted(true);
    goTo(activeRef.current + dir);
  };

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        ref={trackRef}
        onScroll={updateActive}
        onPointerDown={() => setInteracted(true)}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-[26px] border-[1.5px] border-ink bg-ink shadow-[8px_8px_0_#101418]"
      >
        {banners.map((banner, i) => (
          <div
            key={banner.key}
            ref={(el) => {
              slideRefs.current[i] = el;
            }}
            className="relative aspect-[3/1] w-full shrink-0 snap-start snap-always overflow-hidden"
          >
            <Link href={banner.href} className="group absolute inset-0 block focus-visible:outline-none">
              <picture>
                <source type="image/avif" srcSet={buildSrcSet(banner.image, "avif")} sizes={SIZES} />
                <img
                  src={`/images/banners/${banner.image}-2048.webp`}
                  srcSet={buildSrcSet(banner.image, "webp")}
                  sizes={SIZES}
                  alt={banner.alt}
                  width={banner.width}
                  height={banner.height}
                  decoding="async"
                  className="size-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.025]"
                />
              </picture>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[24px] ring-vermilion ring-inset transition-all duration-200 group-focus-visible:ring-4"
              />
            </Link>
          </div>
        ))}
      </div>

      {banners.length > 1 ? (
        <>
          <button
            type="button"
            aria-label={prevLabel}
            onClick={() => step(-1)}
            className="absolute start-3 top-[calc(50%-1.375rem)] z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full border-[1.5px] border-ink bg-cream text-ink shadow-[3px_3px_0_#101418] transition-colors hover:bg-lime md:grid"
          >
            <ArrowRight size={18} className="rotate-180 rtl:rotate-0" />
          </button>
          <button
            type="button"
            aria-label={nextLabel}
            onClick={() => step(1)}
            className="absolute end-3 top-[calc(50%-1.375rem)] z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full border-[1.5px] border-ink bg-cream text-ink shadow-[3px_3px_0_#101418] transition-colors hover:bg-lime md:grid"
          >
            <ArrowRight size={18} className="rtl:rotate-180" />
          </button>

          <div className="mt-3 flex items-center justify-center gap-2">
            {banners.map((banner, i) => (
              <button
                key={banner.key}
                type="button"
                aria-label={`${banner.title} â€” ${i + 1}/${banners.length}`}
                aria-current={i === active ? "true" : undefined}
                onClick={() => {
                  setInteracted(true);
                  goTo(i);
                }}
                className="group grid h-8 place-items-center px-1"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2.5 rounded-full border-[1.5px] border-ink transition-all duration-300 ${
                    i === active ? "w-8 bg-vermilion" : "w-2.5 bg-cream group-hover:bg-lime"
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
