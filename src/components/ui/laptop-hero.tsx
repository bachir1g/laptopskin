// Stylised three-quarter laptop illustration used as the homepage hero visual.
// Bold ink outlines, flat blocks of colour and screen artwork mapped in
// perspective - an editorial illustration rather than a photo or 3D render.

type Pt = [number, number];

function lerp(a: Pt, b: Pt, t: number): Pt {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function quadPoint(bl: Pt, br: Pt, tl: Pt, u: number, v: number): Pt {
  const bottom = lerp(bl, br, u);
  const top = lerp(tl, [tl[0] + (br[0] - bl[0]), tl[1] + (br[1] - bl[1])], u);
  return lerp(bottom, top, v);
}

function poly(points: Pt[]): string {
  return points.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ");
}

export function LaptopHero({
  svg,
  alt,
  className = "",
}: {
  svg: string;
  alt: string;
  className?: string;
}) {
  const href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const INK = "#101418";
  const CREAM = "#F6F3EC";
  const COBALT = "#2D5BFF";
  const LIME = "#D9F24A";
  const VERM = "#FF4D2E";

  const BL: Pt = [300, 372];
  const BR: Pt = [640, 408];
  const TL: Pt = [330, 92];
  const TR: Pt = [670, 128];

  const iTL: Pt = [342, 114];
  const iTR: Pt = [654, 145];
  const iBL: Pt = [316, 350];
  const iBR: Pt = [628, 383];

  const W = 1200;
  const H = 800;
  const a = (iTR[0] - iTL[0]) / W;
  const b = (iTR[1] - iTL[1]) / W;
  const c = (iBL[0] - iTL[0]) / H;
  const d = (iBL[1] - iTL[1]) / H;
  const matrix = `matrix(${a} ${b} ${c} ${d} ${iTL[0]} ${iTL[1]})`;

  const FL: Pt = [190, 548];
  const FR: Pt = [760, 588];

  const kBL: Pt = [330, 402];
  const kBR: Pt = [614, 432];
  const kFL: Pt = [268, 514];
  const kFR: Pt = [692, 544];

  const rows = 5;
  const cols = 14;
  const keys: string[] = [];
  for (let r = 0; r < rows; r++) {
    const v0 = 0.08 + (r / rows) * 0.74;
    const v1 = 0.08 + ((r + 0.82) / rows) * 0.74;
    for (let col = 0; col < cols; col++) {
      const u0 = 0.05 + (col / cols) * 0.9;
      const u1 = 0.05 + ((col + 0.82) / cols) * 0.9;
      keys.push(poly([quadPoint(kBL, kBR, kFL, u0, v1), quadPoint(kBL, kBR, kFL, u1, v1), quadPoint(kBL, kBR, kFL, u1, v0), quadPoint(kBL, kBR, kFL, u0, v0)]));
    }
  }

  const tp = [
    quadPoint(kBL, kBR, kFL, 0.38, 0.62),
    quadPoint(kBL, kBR, kFL, 0.62, 0.62),
    quadPoint(kBL, kBR, kFL, 0.62, 0.9),
    quadPoint(kBL, kBR, kFL, 0.38, 0.9),
  ];

  return (
    <svg viewBox="150 50 660 590" className={className} role="img" aria-label={alt}>
      <defs>
        <clipPath id="hero-screen">
          <polygon points={poly([iTL, iTR, iBR, iBL])} />
        </clipPath>
        <pattern id="hero-dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.5" fill={INK} opacity="0.22" />
        </pattern>
      </defs>

      {/* hard graphic shadow */}
      <path
        d={`M${FL[0] - 40} ${FL[1] + 46} L${FR[0] + 36} ${FR[1] + 46} L${BR[0] + 46} ${BR[1] + 66} L${BL[0] - 14} ${BL[1] + 62} Z`}
        fill={INK}
        opacity="0.2"
      />
      <path
        d={`M${FL[0] - 10} ${FL[1] + 30} L${FR[0] + 16} ${FR[1] + 30} L${BR[0] + 20} ${BR[1] + 44} L${BL[0] - 4} ${BL[1] + 38} Z`}
        fill="url(#hero-dots)"
      />

      {/* lid back face */}
      <polygon points={poly([BL, BR, TR, TL])} fill={INK} />
      <polygon points={poly([BL, BR, TR, TL])} fill="none" stroke={INK} strokeWidth="10" strokeLinejoin="round" />
      <polygon points={poly([[BL[0] + 6, BL[1] - 4], [BR[0] - 6, BR[1] - 4], [TR[0] - 6, TR[1] + 4], [TL[0] + 6, TL[1] + 4]])} fill="#1A222C" />
      {/* lime spine stripe */}
      <polygon points={poly([[(BL[0] + TL[0]) / 2, (BL[1] + TL[1]) / 2], [(BR[0] + TR[0]) / 2, (BR[1] + TR[1]) / 2], [(BR[0] + TR[0]) / 2 + 3, (BR[1] + TR[1]) / 2 + 14], [(BL[0] + TL[0]) / 2 + 3, (BL[1] + TL[1]) / 2 + 14]])} fill={LIME} opacity="0.9" />
      {/* top edge highlight */}
      <path d={`M${TL[0]} ${TL[1]} L${TR[0]} ${TR[1]}`} stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <path d={`M${TL[0] + 8} ${TL[1] + 10} L${TR[0] - 8} ${TR[1] + 8}`} stroke="#fff" strokeOpacity="0.18" strokeWidth="2.5" />

      {/* base deck */}
      <polygon points={poly([FL, FR, BR, BL])} fill={COBALT} />
      <polygon points={poly([FL, FR, BR, BL])} fill="none" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <polygon points={poly([[FL[0] + 12, FL[1] - 8], [FR[0] - 12, FR[1] - 8], [BR[0] - 10, BR[1] + 2], [BL[0] + 10, BL[1] + 2]])} fill={INK} opacity="0.25" />

      {/* keyboard field */}
      <polygon points={poly([kFL, kFR, kBR, kBL])} fill="#16244F" stroke={INK} strokeWidth="4" />
      <g fill={CREAM} stroke={INK} strokeWidth="1">
        {keys.map((points, i) => (
          <polygon key={i} points={points} />
        ))}
      </g>

      {/* function row + power key */}
      <polygon
        points={poly([
          quadPoint(kBL, kBR, kFL, 0.05, 0.86),
          quadPoint(kBL, kBR, kFL, 0.95, 0.86),
          quadPoint(kBL, kBR, kFL, 0.95, 0.93),
          quadPoint(kBL, kBR, kFL, 0.05, 0.93),
        ])}
        fill={CREAM}
        stroke={INK}
        strokeWidth="1"
      />
      <circle cx={quadPoint(kBL, kBR, kFL, 0.97, 0.9)[0]} cy={quadPoint(kBL, kBR, kFL, 0.97, 0.9)[1]} r="4" fill={VERM} stroke={INK} strokeWidth="1.5" />

      {/* trackpad */}
      <polygon points={poly(tp)} fill="#1E3FB8" stroke={INK} strokeWidth="3" />

      {/* front lip */}
      <path
        d={`M${FL[0]} ${FL[1]} L${FR[0]} ${FR[1]} L${FR[0] + 10} ${FR[1] + 16} Q${FR[0] - 20} ${FR[1] + 24} ${FL[0] - 30} ${FL[1] + 18} Z`}
        fill={INK}
      />
      <path d={`M${FL[0] - 4} ${FL[1] + 8} L${FR[0] + 4} ${FR[1] + 8}`} stroke={LIME} strokeWidth="3" />

      {/* hinge */}
      <polygon points={poly([[BL[0], BL[1] - 4], [BR[0], BR[1] - 4], [BR[0], BR[1] + 8], [BL[0], BL[1] + 8]])} fill={INK} />

      {/* screen bezel */}
      <polygon points={poly([iTL, iTR, iBR, iBL])} fill="#06080B" />
      <polygon points={poly([iTL, iTR, iBR, iBL])} fill="none" stroke={INK} strokeWidth="4" />
      {/* chin + camera */}
      <polygon points={poly([iBL, iBR, [iBR[0], iBR[1] + 14], [iBL[0], iBL[1] + 14]])} fill="#06080B" />
      <circle cx={(iTL[0] + iTR[0]) / 2} cy={(iTL[1] + iTR[1]) / 2 - 8} r="3" fill={LIME} />

      {/* artwork on screen, affine-mapped into the screen quad */}
      <g clipPath="url(#hero-screen)">
        <g transform={matrix}>
          <image href={href} width={W} height={H} preserveAspectRatio="xMidYMid slice" />
        </g>
        <polygon points={poly([iTL, iTR, iBR, iBL])} fill="#fff" opacity="0.06" />
        <polygon points={poly([[iTL[0] + 34, iTL[1]], [iTL[0] + 110, iTL[1]], [iBL[0] + 20, iBL[1]], [iBL[0] - 56, iBL[1]]])} fill="#fff" opacity="0.18" />
        <polygon points={poly([[iTL[0] + 132, iTL[1]], [iTL[0] + 152, iTL[1]], [iBL[0] + 62, iBL[1]], [iBL[0] + 42, iBL[1]]])} fill="#fff" opacity="0.12" />
      </g>
      <polygon points={poly([iTL, iTR, iBR, iBL])} fill="none" stroke={INK} strokeWidth="5" />

      {/* atelier sticker on the lid corner */}
      <g transform="translate(606 372) rotate(-14)">
        <circle r="40" fill={LIME} stroke={INK} strokeWidth="5" />
        <circle r="31" fill="none" stroke={INK} strokeWidth="1.8" strokeDasharray="4 5" />
        <text y="-3" textAnchor="middle" fontSize="14" fontWeight="900" fill={INK} fontFamily="Arial, sans-serif" letterSpacing="1">
          LAMSA
        </text>
        <text y="11" textAnchor="middle" fontSize="8" fontWeight="700" fill={INK} fontFamily="Arial, sans-serif" letterSpacing="1.5">
          ATELIER
        </text>
        <text y="21" textAnchor="middle" fontSize="7" fontWeight="700" fill={INK} fontFamily="Arial, sans-serif" letterSpacing="2">
          DZ
        </text>
      </g>

      {/* little vermilion decal on the deck */}
      <g transform="translate(700 566) rotate(8)">
        <rect x="-27" y="-13" width="54" height="26" rx="4" fill={VERM} stroke={INK} strokeWidth="3" />
        <text y="4" textAnchor="middle" fontSize="10" fontWeight="900" fill={INK} fontFamily="Arial, sans-serif" letterSpacing="1.5">
          N°01
        </text>
      </g>
    </svg>
  );
}
