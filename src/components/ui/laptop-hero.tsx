// Cinematic three-quarter laptop render used as the homepage hero visual.
// It is a hand-built vector render (no photos, no licensed 3D assets): metal
// gradients, keyboard, glass reflections and studio shadows.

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

  // lid (back face) parallelogram
  const BL: Pt = [300, 372];
  const BR: Pt = [640, 408];
  const TL: Pt = [330, 92];
  const TR: Pt = [670, 128];

  // screen inner area (bezel)
  const iTL: Pt = [338, 112];
  const iTR: Pt = [654, 145];
  const iBL: Pt = [312, 352];
  const iBR: Pt = [628, 385];

  const W = 1200;
  const H = 800;
  const a = (iTR[0] - iTL[0]) / W;
  const b = (iTR[1] - iTL[1]) / W;
  const c = (iBL[0] - iTL[0]) / H;
  const d = (iBL[1] - iTL[1]) / H;
  const matrix = `matrix(${a} ${b} ${c} ${d} ${iTL[0]} ${iTL[1]})`;

  // base / keyboard deck
  const FL: Pt = [190, 548];
  const FR: Pt = [760, 588];

  // keyboard field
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
      const p1 = quadPoint(kBL, kBR, kFL, u0, v1);
      const p2 = quadPoint(kBL, kBR, kFL, u1, v1);
      const p3 = quadPoint(kBL, kBR, kFL, u1, v0);
      const p4 = quadPoint(kBL, kBR, kFL, u0, v0);
      keys.push(poly([p1, p2, p3, p4]));
    }
  }

  // trackpad
  const tp = [
    quadPoint(kBL, kBR, kFL, 0.38, 0.62),
    quadPoint(kBL, kBR, kFL, 0.62, 0.62),
    quadPoint(kBL, kBR, kFL, 0.62, 0.9),
    quadPoint(kBL, kBR, kFL, 0.38, 0.9),
  ];

  const speakerDots: Pt[] = [];
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 2; col++) {
      speakerDots.push(quadPoint(kBL, kBR, kFL, 0.015 + col * 0.02, 0.15 + r * 0.09));
      speakerDots.push(quadPoint(kBL, kBR, kFL, 0.965 + col * 0.02, 0.15 + r * 0.09));
    }
  }

  return (
    <svg viewBox="150 50 660 590" className={className} role="img" aria-label={alt}>
      <defs>
        <clipPath id="hero-screen">
          <polygon points={poly([iTL, iTR, iBR, iBL])} />
        </clipPath>
        <linearGradient id="hero-lid" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#454E59" />
          <stop offset="0.35" stopColor="#262D35" />
          <stop offset="0.7" stopColor="#171C22" />
          <stop offset="1" stopColor="#0A0D10" />
        </linearGradient>
        <linearGradient id="hero-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#333B44" />
          <stop offset="0.25" stopColor="#1D232A" />
          <stop offset="1" stopColor="#0B0E12" />
        </linearGradient>
        <linearGradient id="hero-edge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="0.15" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hero-glare" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="hero-screenlight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C6F135" stopOpacity="0.14" />
          <stop offset="1" stopColor="#C6F135" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="hero-floor" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000000" stopOpacity="0.55" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <filter id="hero-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id="hero-blur-sm" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* floor shadow */}
      <ellipse cx="470" cy="600" rx="330" ry="46" fill="url(#hero-floor)" />
      <ellipse cx="470" cy="585" rx="240" ry="20" fill="#000" opacity="0.5" filter="url(#hero-blur)" />

      {/* base deck */}
      <polygon points={poly([FL, FR, BR, BL])} fill="url(#hero-deck)" />
      <polygon points={poly([FL, FR, BR, BL])} fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="2" />
      <polygon points={poly([[FL[0] + 14, FL[1] - 10], [FR[0] - 14, FR[1] - 10], [BR[0] - 8, BR[1] + 4], [BL[0] + 8, BL[1] + 4]])} fill="#14181E" opacity="0.55" />

      {/* keyboard field */}
      <polygon points={poly([kFL, kFR, kBR, kBL])} fill="#0E1217" />
      <g fill="#262E37" stroke="#0A0D11" strokeWidth="0.6">
        {keys.map((points, i) => (
          <polygon key={i} points={points} />
        ))}
      </g>

      {/* function row + power key */}
      <polygon points={poly([quadPoint(kBL, kBR, kFL, 0.05, 0.86), quadPoint(kBL, kBR, kFL, 0.95, 0.86), quadPoint(kBL, kBR, kFL, 0.95, 0.93), quadPoint(kBL, kBR, kFL, 0.05, 0.93)])} fill="#161B21" stroke="#0A0D11" strokeWidth="0.6" />
      <circle cx={quadPoint(kBL, kBR, kFL, 0.97, 0.9)[0]} cy={quadPoint(kBL, kBR, kFL, 0.97, 0.9)[1]} r="3.4" fill="#2B333C" />

      {/* trackpad */}
      <polygon points={poly(tp)} fill="#20262E" stroke="#0A0D11" strokeWidth="1" />
      <polygon points={poly([tp[0], tp[1], [tp[1][0] - 2, tp[1][1] - 3], [tp[0][0] - 2, tp[0][1] - 3]])} fill="#ffffff" opacity="0.05" />

      {/* speakers */}
      <g fill="#2B333C" opacity="0.8">
        {speakerDots.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r="1.5" />
        ))}
      </g>

      {/* front lip */}
      <path d={`M${FL[0]} ${FL[1]} L${FR[0]} ${FR[1]} L${FR[0] + 10} ${FR[1] + 14} Q${FR[0] - 20} ${FR[1] + 22} ${FL[0] - 30} ${FL[1] + 16} Z`} fill="#080B0E" />
      <path d={`M${FL[0] - 20} ${FL[1] + 2} L${FR[0] + 4} ${FR[1] + 2}`} stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1.4" />

      {/* hinge */}
      <polygon points={poly([[BL[0], BL[1] - 2], [BR[0], BR[1] - 2], [BR[0], BR[1] + 9], [BL[0], BL[1] + 9]])} fill="#05070A" />

      {/* lid */}
      <polygon points={poly([BL, BR, TR, TL])} fill="url(#hero-lid)" />
      <polygon points={poly([BL, BR, TR, TL])} fill="url(#hero-edge)" />
      <polygon points={poly([BL, BR, TR, TL])} fill="none" stroke="#000" strokeOpacity="0.55" strokeWidth="1.5" />

      {/* chin + camera */}
      <polygon points={poly([iBL, iBR, [iBR[0], iBR[1] + 12], [iBL[0], iBL[1] + 12]])} fill="#06080B" />
      <circle cx={(iTL[0] + iTR[0]) / 2} cy={(iTL[1] + iTR[1]) / 2 - 7} r="2.6" fill="#11161C" />
      <circle cx={(iTL[0] + iTR[0]) / 2 - 0.7} cy={(iTL[1] + iTR[1]) / 2 - 7.7} r="0.8" fill="#3B4650" />

      {/* bezel */}
      <polygon points={poly([iTL, iTR, iBR, iBL])} fill="#04060A" />

      {/* artwork on screen, affine-mapped into the screen quad */}
      <g clipPath="url(#hero-screen)">
        <g transform={matrix}>
          <image href={href} width={W} height={H} preserveAspectRatio="xMidYMid slice" />
        </g>
        <polygon points={poly([iTL, iTR, iBR, iBL])} fill="url(#hero-glare)" />
        <polygon points={poly([iTL, iTR, iBR, iBL])} fill="url(#hero-screenlight)" />
        {/* diagonal studio reflection */}
        <polygon points={poly([[iTL[0] + 30, iTL[1]], [iTL[0] + 150, iTL[1]], [iBL[0] + 30, iBL[1]], [iBL[0] - 90, iBL[1]]])} fill="#ffffff" opacity="0.06" />
      </g>
      <polygon points={poly([iTL, iTR, iBR, iBL])} fill="none" stroke="#000" strokeOpacity="0.8" strokeWidth="1.6" />

      {/* screen bloom on the deck */}
      <polygon points={poly([kBL, kBR, kFL, kFR])} fill="#C6F135" opacity="0.03" />

      {/* lid specular edge */}
      <path d={`M${TL[0]} ${TL[1]} L${TR[0]} ${TR[1]}`} stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.6" />
      <path d={`M${BL[0]} ${BL[1]} L${TL[0]} ${TL[1]}`} stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1.2" />

      {/* floor reflection */}
      <g opacity="0.08" filter="url(#hero-blur-sm)">
        <polygon points={poly([[FL[0], FL[1] + 18], [FR[0], FR[1] + 18], [FR[0] - 40, FR[1] + 60], [FL[0] + 40, FL[1] + 54]])} fill="#C6F135" />
      </g>
    </svg>
  );
}
