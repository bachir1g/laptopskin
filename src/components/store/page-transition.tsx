"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

const COVER_MS = 420;
const REVEAL_MS = 600;
const FLIGHT_MS = 620;
const MAX_WAIT_MS = 2600;
const TARGET_WAIT_MS = 1100;
const TARGET_POLL_MS = 32;
const PRODUCT_PATH_RE = /^\/[^/]+\/product\/([^/?#]+)\/?$/;
const STOREFRONT_PATH_RE = /^\/(ar|fr|en)(\/|$)/;

type Rect = { left: number; top: number; width: number; height: number };
type Morph = { slug: string; src: string; rect: Rect };

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function captureMorph(anchor: HTMLAnchorElement, href: string): Morph | null {
  const path = href.split(/[?#]/)[0];
  const match = PRODUCT_PATH_RE.exec(path);
  if (!match) return null;
  const slug = decodeURIComponent(match[1]);
  const card = anchor.closest("[data-product-card]");
  const img = card?.querySelector<HTMLImageElement>("img[data-product-art]");
  if (!img) return null;
  const rect = img.getBoundingClientRect();
  if (rect.width < 24 || rect.height < 24) return null;
  if (rect.bottom < 0 || rect.top > window.innerHeight) return null;
  const src = img.currentSrc || img.src;
  if (!src) return null;
  return { slug, src, rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height } };
}

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function PageTransition() {
  const router = useRouter();
  const overlayRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const morphRef = useRef(false);
  const cloneRef = useRef<HTMLDivElement | null>(null);
  const tokenRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const pollRef = useRef<number | null>(null);
  const searchTimerRef = useRef<number | null>(null);

  const clearOverlayTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const clearSearchTimer = useCallback(() => {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  }, []);

  const removeClone = useCallback((fade = false) => {
    const clone = cloneRef.current;
    if (!clone) return;
    cloneRef.current = null;
    if (!fade) {
      clone.remove();
      return;
    }
    clone
      .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" })
      .finished.then(() => clone.remove())
      .catch(() => clone.remove());
  }, []);

  const cancelMorph = useCallback(() => {
    tokenRef.current += 1;
    clearSearchTimer();
    removeClone(false);
    morphRef.current = false;
    delete document.documentElement.dataset.morph;
  }, [clearSearchTimer, removeClone]);

  const releaseTarget = useCallback((delay = 240) => {
    const root = document.documentElement;
    if (root.dataset.morph === "show") return;
    if (root.dataset.morph !== "hide") {
      delete root.dataset.morph;
      return;
    }
    root.dataset.morph = "show";
    window.setTimeout(() => {
      if (root.dataset.morph === "show") delete root.dataset.morph;
    }, delay);
  }, []);

  const startNavigation = useCallback(
    (href: string, anchor: HTMLAnchorElement) => {
      const overlay = overlayRef.current;
      if (!overlay || busyRef.current) return;
      busyRef.current = true;
      clearOverlayTimers();
      cancelMorph();
      const token = tokenRef.current;

      const fromUrl = window.location.pathname + window.location.search;
      const morph = captureMorph(anchor, href);
      overlay.dataset.phase = "cover";

      if (morph) {
        morphRef.current = true;
        document.documentElement.dataset.morph = "hide";
        const outer = document.createElement("div");
        outer.className = "morph-clone";
        outer.setAttribute("aria-hidden", "true");
        outer.style.left = `${morph.rect.left}px`;
        outer.style.top = `${morph.rect.top}px`;
        outer.style.width = `${morph.rect.width}px`;
        outer.style.height = `${morph.rect.height}px`;
        outer.style.borderRadius = "22px";
        outer.style.boxShadow = "0 12px 30px -8px rgba(16,20,24,0.4), 5px 5px 0 0 rgba(16,20,24,0)";
        const lift = document.createElement("div");
        lift.className = "morph-clone__lift";
        const cover = document.createElement("img");
        cover.src = morph.src;
        cover.alt = "";
        cover.decoding = "async";
        const contain = document.createElement("img");
        contain.src = morph.src;
        contain.alt = "";
        contain.decoding = "async";
        contain.className = "is-contain";
        lift.append(cover, contain);
        outer.append(lift);
        document.body.append(outer);
        cloneRef.current = outer;
        lift.animate(
          [
            { transform: "translateY(0) scale(1) rotate(0deg)" },
            { transform: "translateY(-10px) scale(1.035) rotate(-0.8deg)" },
          ],
          { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
        );
      }

      router.push(href);
      const startedAt = performance.now();
      let revealed = false;

      const finish = () => {
        if (token !== tokenRef.current || !busyRef.current) return;
        clearOverlayTimers();
        overlay.dataset.phase = "";
        busyRef.current = false;
        if (!morphRef.current) releaseTarget(360);
      };

      const flyToTarget = (m: Morph) => {
        const isCurrent = () => token === tokenRef.current;

        const drop = () => {
          if (!isCurrent()) return;
          clearSearchTimer();
          morphRef.current = false;
          releaseTarget(220);
          removeClone(true);
        };

        const land = (to: Rect) => {
          if (!isCurrent()) return;
          clearSearchTimer();
          const outer = cloneRef.current;
          const lift = outer?.querySelector<HTMLElement>(".morph-clone__lift");
          const contain = outer?.querySelector<HTMLElement>("img.is-contain");
          if (!outer || !lift) {
            drop();
            return;
          }
          const from = m.rect;
          const flight = outer.animate(
            [
              {
                left: `${from.left}px`,
                top: `${from.top}px`,
                width: `${from.width}px`,
                height: `${from.height}px`,
                borderRadius: "22px",
                boxShadow: "0 12px 30px -8px rgba(16,20,24,0.4), 5px 5px 0 0 rgba(16,20,24,0)",
              },
              {
                left: `${mix(from.left, to.left, 0.55)}px`,
                top: `${mix(from.top, to.top, 0.55) - 30}px`,
                width: `${mix(from.width, to.width, 0.55)}px`,
                height: `${mix(from.height, to.height, 0.55)}px`,
                borderRadius: "20px",
                boxShadow: "0 30px 48px -14px rgba(16,20,24,0.45), 0 0 0 0 rgba(16,20,24,0)",
              },
              {
                left: `${to.left}px`,
                top: `${to.top}px`,
                width: `${to.width}px`,
                height: `${to.height}px`,
                borderRadius: "16px",
                boxShadow: "5px 5px 0 0 rgba(16,20,24,1), 0 12px 30px -10px rgba(16,20,24,0)",
              },
            ],
            { duration: FLIGHT_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
          );
          lift.animate(
            [
              { transform: "translateY(-10px) scale(1.035) rotate(-0.8deg)" },
              { transform: "translateY(0) scale(1) rotate(0.55deg)", offset: 0.62 },
              { transform: "translateY(0) scale(1) rotate(0deg)" },
            ],
            { duration: FLIGHT_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
          );
          contain?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], {
            duration: FLIGHT_MS,
            easing: "ease-out",
            fill: "forwards",
          });
          flight.finished
            .then(() => {
              if (!isCurrent()) {
                outer.remove();
                return;
              }
              morphRef.current = false;
              if (cloneRef.current !== outer) {
                outer.remove();
                return;
              }
              cloneRef.current = null;
              releaseTarget(420);
              outer
                .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" })
                .finished.then(() => outer.remove())
                .catch(() => outer.remove());
            })
            .catch(() => {
              if (cloneRef.current === outer) cloneRef.current = null;
              outer.remove();
              if (isCurrent()) {
                morphRef.current = false;
                releaseTarget(120);
              }
            });
        };

        const waitStarted = performance.now();
        const tryFind = () => {
          searchTimerRef.current = null;
          if (!isCurrent()) return;
          const el = document.querySelector<HTMLElement>(`[data-morph-target="${m.slug}"]`);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight) {
              land({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
              return;
            }
          }
          if (performance.now() - waitStarted > TARGET_WAIT_MS) {
            drop();
            return;
          }
          searchTimerRef.current = window.setTimeout(tryFind, TARGET_POLL_MS);
        };
        tryFind();
      };

      const reveal = () => {
        if (revealed || token !== tokenRef.current) return;
        revealed = true;
        overlay.dataset.phase = "reveal";
        if (morph) flyToTarget(morph);
        timersRef.current.push(window.setTimeout(finish, REVEAL_MS + 40));
      };

      pollRef.current = window.setInterval(() => {
        const nowUrl = window.location.pathname + window.location.search;
        const elapsed = performance.now() - startedAt;
        if (nowUrl !== fromUrl && elapsed >= COVER_MS * 0.8) {
          if (pollRef.current !== null) {
            window.clearInterval(pollRef.current);
            pollRef.current = null;
          }
          if (morph) window.scrollTo(0, 0);
          reveal();
        }
      }, 40);

      timersRef.current.push(window.setTimeout(reveal, MAX_WAIT_MS));
    },
    [cancelMorph, clearOverlayTimers, clearSearchTimer, releaseTarget, removeClone, router],
  );

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.dataset.noTransition !== undefined) return;
      const raw = anchor.getAttribute("href");
      if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:") || raw.startsWith("javascript:")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (!STOREFRONT_PATH_RE.test(url.pathname) || !STOREFRONT_PATH_RE.test(window.location.pathname)) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      if (busyRef.current) {
        event.preventDefault();
        return;
      }
      if (event.defaultPrevented) return;
      if (prefersReducedMotion()) return;

      event.preventDefault();
      startNavigation(url.pathname + url.search + url.hash, anchor);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [startNavigation]);

  useEffect(() => {
    return () => {
      tokenRef.current += 1;
      for (const id of timersRef.current) window.clearTimeout(id);
      if (pollRef.current !== null) window.clearInterval(pollRef.current);
      if (searchTimerRef.current !== null) window.clearTimeout(searchTimerRef.current);
      cloneRef.current?.remove();
      delete document.documentElement.dataset.morph;
    };
  }, []);

  return (
    <div ref={overlayRef} className="page-paper" aria-hidden="true">
      <div className="page-paper__sheet">
        <span className="page-paper__stamp">LAMSA</span>
      </div>
    </div>
  );
}
