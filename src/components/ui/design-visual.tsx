const cache = new Map<string, string>();

export function designSrc(slug: string): string {
  return `/api/design/${slug}`;
}

export function svgToDataUri(svg: string): string {
  const cached = cache.get(svg);
  if (cached) return cached;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  if (cache.size < 200) cache.set(svg, uri);
  return uri;
}

function hashId(svg: string): string {
  let h = 2166136261;
  for (let i = 0; i < Math.min(svg.length, 500); i++) {
    h ^= svg.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `d${(h >>> 0).toString(36)}`;
}

type ArtProps = { svg?: string; slug?: string; alt: string };

export function DesignArt({ svg, slug, alt, className = "", imgClassName = "" }: ArtProps & { className?: string; imgClassName?: string }) {
  const src = slug ? designSrc(slug) : svg ? svgToDataUri(svg) : "";
  return (
    <div className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className={`h-full w-full object-cover ${imgClassName}`} loading="lazy" />
    </div>
  );
}

// A closed-lid laptop seen from above, in a studio-like vector render:
// metal edge, inset skin, glass glare, hinge, base lip with ports and a soft
// floor shadow. Stylised but built to read as a real product.
export function LaptopMockup({
  svg,
  slug,
  alt,
  className = "",
  dark = false,
}: ArtProps & { className?: string; dark?: boolean }) {
  const href = slug ? designSrc(slug) : svgToDataUri(svg ?? "");
  const uid = (slug ?? hashId(svg ?? "")).replace(/[^a-z0-9]/gi, "");
  const frameTop = dark ? "#2E353E" : "#39424C";
  const frameBottom = dark ? "#14181D" : "#1B2128";
  const baseTop = dark ? "#1A1F25" : "#232A32";
  const baseBottom = dark ? "#07090C" : "#0C1014";
  return (
    <svg viewBox="0 0 640 440" className={className} role="img" aria-label={alt}>
      <defs>
        <clipPath id={`lid-${uid}`}>
          <rect x="122" y="58" width="396" height="252" rx="9" />
        </clipPath>
        <linearGradient id={`frame-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={frameTop} />
          <stop offset="0.55" stopColor={frameBottom} />
          <stop offset="1" stopColor="#0A0D10" />
        </linearGradient>
        <linearGradient id={`base-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={baseTop} />
          <stop offset="1" stopColor={baseBottom} />
        </linearGradient>
        <linearGradient id={`glare-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id={`edge-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={`blur-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      {/* floor shadow */}
      <ellipse cx="320" cy="388" rx="238" ry="20" fill="#000" opacity="0.22" filter={`url(#blur-${uid})`} />
      <ellipse cx="320" cy="388" rx="150" ry="10" fill="#000" opacity="0.16" filter={`url(#blur-${uid})`} />

      {/* base lip */}
      <path d="M92 338 h456 q12 0 15 12 l4 18 q2 12 -12 12 H85 q-14 0 -12 -12 l4 -18 q3 -12 15 -12 Z" fill={`url(#base-${uid})`} />
      <path d="M92 338 h456" stroke="#000" opacity="0.45" strokeWidth="2" />
      <rect x="292" y="344" width="56" height="6" rx="3" fill="#05070A" opacity="0.9" />
      <g fill="#05070A" opacity="0.75">
        <rect x="120" y="352" width="16" height="5" rx="2.5" />
        <rect x="504" y="352" width="16" height="5" rx="2.5" />
      </g>

      {/* lid frame */}
      <rect x="106" y="42" width="428" height="286" rx="20" fill={`url(#frame-${uid})`} />
      <rect x="106" y="42" width="428" height="286" rx="20" fill={`url(#edge-${uid})`} />
      <rect x="112" y="48" width="416" height="274" rx="16" fill="#06080B" />

      {/* skin */}
      <image
        href={href}
        x="122"
        y="58"
        width="396"
        height="252"
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#lid-${uid})`}
      />
      <rect x="122" y="58" width="396" height="252" rx="9" fill={`url(#glare-${uid})`} />
      <rect x="122" y="58" width="396" height="252" rx="9" fill="none" stroke="#000" opacity="0.35" />

      {/* camera + hinge */}
      <circle cx="320" cy="51" r="2.3" fill="#1E252D" />
      <circle cx="320" cy="51" r="1" fill="#39434E" />
      <rect x="280" y="326" width="80" height="4" rx="2" fill="#05070A" opacity="0.8" />

      {/* lid outline */}
      <rect x="106" y="42" width="428" height="286" rx="20" fill="none" stroke="#000" opacity="0.4" />
    </svg>
  );
}
