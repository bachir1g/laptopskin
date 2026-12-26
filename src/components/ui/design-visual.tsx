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

function coverRect(mediaW: number, mediaH: number, boxX: number, boxY: number, boxW: number, boxH: number) {
  const scale = Math.max(boxW / mediaW, boxH / mediaH);
  const width = mediaW * scale;
  const height = mediaH * scale;
  return {
    x: boxX + (boxW - width) / 2,
    y: boxY + (boxH - height) / 2,
    width,
    height,
  };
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

// Closed laptop seen from above: the skin covers the outer lid, drawn with
// bold ink outlines, an offset print shadow and an atelier sticker.
export function LaptopMockup({
  svg,
  slug,
  alt,
  className = "",
  dark = false,
}: ArtProps & { className?: string; dark?: boolean }) {
  const href = slug ? designSrc(slug) : svgToDataUri(svg ?? "");
  const uid = (slug ?? hashId(svg ?? "")).replace(/[^a-z0-9]/gi, "");
  const ink = dark ? "#0A0C0F" : "#101418";
  const frame = dark ? "#222B36" : "#EFE8DA";
  const art = coverRect(1200, 800, 108, 52, 424, 276);
  return (
    <svg viewBox="0 0 640 440" className={className} role="img" aria-label={alt}>
      <defs>
        <clipPath id={`lid-${uid}`}>
          <rect x="108" y="52" width="424" height="276" rx="15" />
        </clipPath>
        <pattern id={`dots-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill={ink} opacity="0.16" />
        </pattern>
      </defs>

      {/* printed offset shadow */}
      <rect x="114" y="70" width="456" height="320" rx="32" fill={ink} opacity={dark ? 0.4 : 0.14} />
      <rect x="184" y="86" width="252" height="272" rx="32" fill={`url(#dots-${uid})`} />

      {/* closed base edge */}
      <path
        d="M104 336 H536 Q548 336 550 348 L553 364 Q556 378 540 378 H100 Q84 378 87 364 L90 348 Q92 336 104 336 Z"
        fill={frame}
        stroke={ink}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <rect x="298" y="359" width="44" height="6" rx="3" fill={ink} />
      <path d="M106 348 H534" stroke="#fff" strokeOpacity={dark ? 0.12 : 0.45} strokeWidth="2" />

      {/* lid exterior */}
      <rect x="88" y="32" width="464" height="316" rx="30" fill={ink} />
      <rect x="100" y="44" width="440" height="292" rx="22" fill={frame} />

      {/* skin wraps the back of the lid */}
      <image
        href={href}
        x={art.x}
        y={art.y}
        width={art.width}
        height={art.height}
        preserveAspectRatio="none"
        clipPath={`url(#lid-${uid})`}
      />
      <rect x="108" y="52" width="424" height="276" rx="15" fill="none" stroke={ink} strokeWidth="3" />

      {/* graphic sheen */}
      <g clipPath={`url(#lid-${uid})`}>
        <path d="M148 52 L252 52 L192 328 L88 328 Z" fill="#fff" opacity="0.12" />
        <path d="M304 52 L334 52 L274 328 L244 328 Z" fill="#fff" opacity="0.08" />
      </g>

      {/* sticker */}
      <g transform="rotate(12 488 84)">
        <circle cx="488" cy="84" r="29" fill="#D9F24A" stroke={ink} strokeWidth="3.5" />
        <circle cx="488" cy="84" r="22" fill="none" stroke={ink} strokeWidth="1.5" strokeDasharray="3 4" />
        <text x="488" y="82" textAnchor="middle" fontSize="11" fontWeight="900" fill={ink} fontFamily="Arial, sans-serif" letterSpacing="0.8">
          LAMSA
        </text>
        <text x="488" y="94" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={ink} fontFamily="Arial, sans-serif" letterSpacing="1.2">
          ORIGINAL
        </text>
      </g>
    </svg>
  );
}

// Open laptop seen from above, showing the skin wrapping the inner deck
// around the keyboard and trackpad. Keys and trackpad stay untouched.
export function LaptopInnerMockup({
  svg,
  slug,
  alt,
  className = "",
  dark = false,
}: ArtProps & { className?: string; dark?: boolean }) {
  const href = slug ? designSrc(slug) : svgToDataUri(svg ?? "");
  const uid = (slug ?? hashId(svg ?? "")).replace(/[^a-z0-9]/gi, "");
  const ink = dark ? "#0A0C0F" : "#101418";
  const frame = dark ? "#222B36" : "#EFE8DA";
  const cream = "#F6F3EC";
  const lime = "#D9F24A";
  const art = coverRect(1200, 800, 118, 214, 404, 208);

  type Pt = [number, number];
  const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const kTL: Pt = [200, 244];
  const kTR: Pt = [440, 244];
  const kBL: Pt = [178, 346];
  const kBR: Pt = [462, 346];
  const quad = (u: number, v: number): Pt => lerp(lerp(kTL, kTR, u), lerp(kBL, kBR, u), v);
  const poly = (points: Pt[]): string => points.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

  const rows = 5;
  const cols = 14;
  const keys: string[] = [];
  for (let r = 0; r < rows; r++) {
    const v0 = 0.08 + (r / rows) * 0.76;
    const v1 = 0.08 + ((r + 0.8) / rows) * 0.76;
    for (let col = 0; col < cols; col++) {
      const u0 = 0.04 + (col / cols) * 0.92;
      const u1 = 0.04 + ((col + 0.82) / cols) * 0.92;
      keys.push(poly([quad(u0, v0), quad(u1, v0), quad(u1, v1), quad(u0, v1)]));
    }
  }

  const deckPath =
    "M176 206 H464 Q486 206 488 220 L530 413 Q534 431 515 431 H125 Q106 431 110 413 L152 220 Q154 206 176 206 Z";
  const innerPath =
    "M181 213 H459 Q478 213 480 225 L520 408 Q523 423 509 423 H131 Q117 423 120 408 L160 225 Q162 213 181 213 Z";

  return (
    <svg viewBox="0 0 640 460" className={className} role="img" aria-label={alt}>
      <defs>
        <clipPath id={`deck-${uid}`}>
          <path d={innerPath} />
        </clipPath>
        <linearGradient id={`screen-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1B2B4D" />
          <stop offset="0.58" stopColor="#101A2C" />
          <stop offset="1" stopColor="#070B12" />
        </linearGradient>
        <pattern id={`dots-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill={ink} opacity="0.16" />
        </pattern>
      </defs>

      {/* printed offset shadow */}
      <rect x="118" y="212" width="420" height="222" rx="30" fill={ink} opacity={dark ? 0.4 : 0.14} />
      <rect x="180" y="226" width="270" height="198" rx="28" fill={`url(#dots-${uid})`} />

      {/* neutral screen */}
      <rect x="154" y="22" width="332" height="180" rx="18" fill={ink} />
      <rect x="166" y="34" width="308" height="152" rx="10" fill={`url(#screen-${uid})`} />
      <circle cx="216" cy="86" r="34" fill="#2D5BFF" opacity="0.22" />
      <circle cx="420" cy="144" r="44" fill="#D9F24A" opacity="0.08" />
      <rect x="194" y="126" width="94" height="6" rx="3" fill="#fff" opacity="0.2" />
      <rect x="194" y="140" width="58" height="6" rx="3" fill="#fff" opacity="0.12" />
      <rect x="388" y="64" width="62" height="40" rx="8" fill="#fff" opacity="0.08" />
      <circle cx="320" cy="28" r="2.2" fill={frame} />

      {/* hinge */}
      <rect x="188" y="196" width="264" height="14" rx="5" fill={ink} />
      <path d="M202 200 H438" stroke="#fff" strokeOpacity="0.16" strokeWidth="2" />

      {/* deck and inner skin */}
      <path d={deckPath} fill={ink} />
      <path d={innerPath} fill={frame} />
      <image
        href={href}
        x={art.x}
        y={art.y}
        width={art.width}
        height={art.height}
        preserveAspectRatio="none"
        clipPath={`url(#deck-${uid})`}
      />
      <path d={innerPath} fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="1.5" />

      {/* keyboard cutout */}
      <polygon
        points="194,236 446,236 470,356 170,356"
        fill="#0B0E12"
        stroke={ink}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <g fill={cream} stroke={ink} strokeWidth="1.1" strokeLinejoin="round">
        {keys.map((points, i) => (
          <polygon key={i} points={points} />
        ))}
      </g>

      {/* trackpad cutout */}
      <polygon points="276,370 364,370 376,408 262,408" fill="#0C131C" stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      <path d="M280 378 H360" stroke="#fff" strokeOpacity="0.14" strokeWidth="1.5" />

      {/* front lip highlight */}
      <path d="M130 424 H510" stroke={cream} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />

      {/* atelier sticker */}
      <g transform="rotate(-8 146 394)">
        <circle cx="146" cy="394" r="17" fill={lime} stroke={ink} strokeWidth="3" />
        <text x="146" y="398" textAnchor="middle" fontSize="11" fontWeight="900" fill={ink} fontFamily="Arial, sans-serif">
          L
        </text>
      </g>
    </svg>
  );
}
