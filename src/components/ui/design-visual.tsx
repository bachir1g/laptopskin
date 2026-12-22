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

export function LaptopMockup({
  svg,
  slug,
  alt,
  className = "",
  dark = false,
}: ArtProps & { className?: string; dark?: boolean }) {
  const href = slug ? designSrc(slug) : svgToDataUri(svg ?? "");
  const uid = slug ?? hashId(svg ?? "");
  const lidFill = dark ? "#05070A" : "#171C22";
  const baseFill = dark ? "#0B0E12" : "#232A32";
  return (
    <svg viewBox="0 0 640 430" className={className} role="img" aria-label={alt}>
      <defs>
        <clipPath id={`lid-${uid}`}>
          <rect x="116" y="50" width="408" height="262" rx="14" />
        </clipPath>
        <linearGradient id={`base-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={baseFill} />
          <stop offset="1" stopColor={dark ? "#05070A" : "#12161B"} />
        </linearGradient>
      </defs>
      <ellipse cx="320" cy="392" rx="248" ry="20" fill="#000" opacity="0.14" />
      <rect x="100" y="34" width="440" height="294" rx="24" fill={lidFill} />
      <image
        href={href}
        x="116"
        y="50"
        width="408"
        height="262"
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#lid-${uid})`}
      />
      <rect x="100" y="34" width="440" height="294" rx="24" fill="none" stroke="#000" opacity="0.25" />
      <circle cx="320" cy="41" r="2.2" fill="#3A434D" />
      <path d="M74 340 h492 l30 30 a12 12 0 0 1 -12 14 H56 a12 12 0 0 1 -12 -14 Z" fill={`url(#base-${uid})`} />
      <path d="M74 340 h492 l4 4 H70 Z" fill="#000" opacity="0.35" />
      <rect x="282" y="338" width="76" height="7" rx="3.5" fill="#05070A" opacity="0.8" />
    </svg>
  );
}
