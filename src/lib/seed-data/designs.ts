// Original artwork library for Lamsa.
// Every design is generated from code as an original vector composition - no
// third-party or copyrighted artwork is used. Stored as SVG in the database.

export type DesignSeed = {
  slug: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  category: string;
  palette: string[];
  tags: string[];
  svg: string;
  popularity: number;
  basePrice: number;
  featured?: boolean;
  active?: boolean;
};

const W = 1200;
const H = 800;

function doc(bg: string, defs: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${bg}"/><defs>${defs}</defs>${body}</svg>`;
}

function lg(id: string, stops: [number, string, number?][], x2 = 1, y2 = 1): string {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
    .map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op !== undefined ? ` stop-opacity="${op}"` : ""}/>`)
    .join("")}</linearGradient>`;
}

function rg(id: string, stops: [number, string, number?][], cx = 0.5, cy = 0.5): string {
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="0.75">${stops
    .map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op !== undefined ? ` stop-opacity="${op}"` : ""}/>`)
    .join("")}</radialGradient>`;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// 1. Monolith - minimal
const monolith = doc(
  "#F2EFE6",
  lg("mono", [[0, "#141414"], [1, "#2B2B2B"]]),
  `<rect x="150" y="120" width="420" height="560" rx="18" fill="url(#mono)"/>
   <rect x="620" y="120" width="14" height="560" fill="#C6F135"/>
   <circle cx="880" cy="400" r="150" fill="none" stroke="#141414" stroke-width="10"/>
   <circle cx="880" cy="400" r="22" fill="#141414"/>
   <text x="150" y="740" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="14" fill="#141414">LAMSA EDITIONS</text>`,
);

// 2. Quiet Desert - minimal / light
const quietDesert = doc(
  "#F7F1E5",
  lg("qd", [[0, "#E9C9A3"], [1, "#F7F1E5"]]),
  `<circle cx="920" cy="180" r="88" fill="#E2703A"/>
   <path d="M0 560 C 220 500, 380 620, 600 560 S 980 500, 1200 560 L1200 800 L0 800 Z" fill="url(#qd)"/>
   <path d="M0 640 C 260 590, 420 700, 680 640 S 1010 590, 1200 650 L1200 800 L0 800 Z" fill="#D9A97C" opacity="0.7"/>
   <path d="M0 720 C 300 670, 520 760, 820 710 S 1060 680, 1200 720 L1200 800 L0 800 Z" fill="#B9825A" opacity="0.55"/>`,
);

// 3. Paper Cut - minimal / artistic
const paperCut = doc(
  "#EFE9DC",
  lg("pc1", [[0, "#3D5A45"], [1, "#2E4434"]]),
  `<path d="M120 680 C 120 380, 380 200, 600 200 C 820 200, 1040 380, 1040 680 Z" fill="url(#pc1)"/>
   <path d="M260 680 C 260 460, 430 330, 600 330 C 770 330, 900 460, 900 680 Z" fill="#EFE9DC"/>
   <path d="M380 680 C 380 540, 480 450, 600 450 C 720 450, 790 540, 790 680 Z" fill="#D98E55"/>
   <circle cx="600" cy="150" r="34" fill="#C6F135"/>`,
);

// 4. Graphite Grid - tech / dark
const graphiteGrid = (() => {
  const lines: string[] = [];
  for (let x = 0; x <= W; x += 60) lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`);
  for (let y = 0; y <= H; y += 60) lines.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`);
  return doc(
    "#0B0E12",
    lg("gg", [[0, "#C6F135", 0.5], [1, "#C6F135", 0]]),
    `<g stroke="#1E2630" stroke-width="1">${lines.join("")}</g>
     <rect x="60" y="60" width="480" height="300" fill="url(#gg)"/>
     <g fill="#C6F135">
       <rect x="300" y="240" width="14" height="14"/><rect x="540" y="420" width="14" height="14"/>
       <rect x="840" y="180" width="14" height="14"/><rect x="960" y="600" width="14" height="14"/>
     </g>
     <g stroke="#C6F135" stroke-width="2" fill="none" opacity="0.9">
       <path d="M307 247 H 540 V 427"/><path d="M847 187 H 1000 V 380"/>
     </g>
     <text x="60" y="740" font-family="monospace" font-size="22" letter-spacing="8" fill="#5B6B7C">GRAPHITE / 04</text>`,
  );
})();

// 5. Circuit Bloom - tech
const circuitBloom = (() => {
  const r = rng(7);
  const traces: string[] = [];
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(r() * 20) * 60 + 30;
    const y = Math.floor(r() * 12) * 60 + 30;
    const len = 2 + Math.floor(r() * 4);
    const dir = r() > 0.5;
    traces.push(
      `<path d="M${x} ${y} ${dir ? `h ${len * 60}` : `v ${len * 60}`}"/>`,
    );
  }
  return doc(
    "#071824",
    `${lg("cb", [[0, "#18E0C0", 0.9], [1, "#1D7DFF", 0.2]])}
     <pattern id="cbp" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="30" cy="30" r="1.4" fill="#123A50"/></pattern>`,
    `<rect width="${W}" height="${H}" fill="url(#cbp)"/>
     <g stroke="url(#cb)" stroke-width="3" fill="none" stroke-linecap="round">${traces.join("")}</g>
     <g fill="#18E0C0">${traces.map((_, i) => `<circle cx="${(i * 91) % W}" cy="${(i * 137) % H}" r="5"/>`).join("")}</g>
     <circle cx="860" cy="300" r="150" fill="none" stroke="#18E0C0" stroke-width="2" opacity="0.5"/>
     <circle cx="860" cy="300" r="96" fill="none" stroke="#1D7DFF" stroke-width="2" opacity="0.6"/>
     <circle cx="860" cy="300" r="34" fill="#18E0C0" opacity="0.9"/>`,
  );
})();

// 6. Hexa - geometric
const hexa = (() => {
  const cells: string[] = [];
  const s = 70;
  const h = Math.sqrt(3) * s;
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 11; col++) {
      const cx = col * 1.5 * s + (row % 2 ? 0.75 * s : 0);
      const cy = row * (h / 2);
      const r = rng(row * 97 + col * 131)();
      const fill = r > 0.82 ? "#C6F135" : r > 0.66 ? "#2C3440" : "none";
      const stroke = fill === "none" ? "#39424F" : "none";
      cells.push(
        `<path d="M${cx} ${cy - s} L${cx + (h / 2)} ${cy - s / 2} L${cx + (h / 2)} ${cy + s / 2} L${cx} ${cy + s} L${cx - (h / 2)} ${cy + s / 2} L${cx - (h / 2)} ${cy - s / 2} Z" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`,
      );
    }
  }
  return doc("#10151C", lg("hx", [[0, "#1B2430"], [1, "#0B0F14"]]), `<rect width="${W}" height="${H}" fill="url(#hx)"/>${cells.join("")}`);
})();

// 7. Casbah Geometry - geometric / cultural
const casbah = (() => {
  const stars: string[] = [];
  const step = 150;
  for (let y = 60; y < H + step; y += step) {
    for (let x = 60; x < W + step; x += step) {
      const pts: string[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i - Math.PI / 2;
        const rr = i % 2 === 0 ? 52 : 22;
        pts.push(`${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`);
      }
      stars.push(`<polygon points="${pts.join(" ")}" fill="none" stroke="#E8D5B5" stroke-width="2.5"/>`);
      stars.push(`<circle cx="${x}" cy="${y}" r="6" fill="#D98E55"/>`);
    }
  }
  return doc(
    "#1E2A38",
    "",
    `<rect width="${W}" height="${H}" fill="#1E2A38"/>
     <g opacity="0.9">${stars.join("")}</g>
     <rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#E8D5B5" stroke-width="24" opacity="0.15"/>`,
  );
})();

// 8. Mint Check - geometric / light
const mintCheck = (() => {
  const cells: string[] = [];
  const n = 10;
  const size = W / n;
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < n; x++) {
      const on = (x + y) % 2 === 0;
      cells.push(
        `<rect x="${x * size + 6}" y="${y * size + 6}" width="${size - 12}" height="${size - 12}" rx="18" fill="${on ? "#BFE3CE" : "#F3EEE3"}"/>`,
      );
    }
  }
  return doc("#F3EEE3", "", cells.join("") + `<circle cx="300" cy="400" r="120" fill="#0E3B2E" opacity="0.92"/><circle cx="300" cy="400" r="52" fill="#C6F135"/>`);
})();

// 9. Aurora Fold - abstract
const aurora = doc(
  "#0A0F1E",
  `${lg("au1", [[0, "#5B2EFF", 0.85], [1, "#5B2EFF", 0]])}
   ${lg("au2", [[0, "#18E0C0", 0.8], [1, "#18E0C0", 0]])}
   ${lg("au3", [[0, "#FF6B9A", 0.7], [1, "#FF6B9A", 0]])}
   <filter id="aublur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="46"/></filter>`,
  `<g filter="url(#aublur)">
     <path d="M-100 500 C 240 280, 520 620, 780 380 S 1120 240, 1320 380 L1320 900 L-100 900 Z" fill="url(#au1)"/>
     <path d="M-100 620 C 260 430, 560 720, 820 500 S 1140 420, 1320 520 L1320 900 L-100 900 Z" fill="url(#au2)"/>
     <path d="M-100 720 C 300 560, 620 800, 900 620 S 1160 560, 1320 640 L1320 900 L-100 900 Z" fill="url(#au3)"/>
   </g>
   <g fill="#EAF2FF" opacity="0.9">
     <circle cx="200" cy="170" r="2"/><circle cx="340" cy="120" r="1.4"/><circle cx="520" cy="200" r="2.2"/>
     <circle cx="760" cy="140" r="1.6"/><circle cx="940" cy="210" r="2"/><circle cx="1080" cy="130" r="1.4"/>
   </g>`,
);

// 10. Solar Flare - abstract
const solarFlare = doc(
  "#120B08",
  `${rg("sf", [[0, "#FF8A3D"], [0.45, "#C93A1D", 0.6], [1, "#120B08", 0]])}
   ${lg("sf2", [[0, "#FFD9A0", 0.9], [1, "#FF6B2C", 0]])}`,
  `<rect width="${W}" height="${H}" fill="#120B08"/>
   <circle cx="760" cy="360" r="420" fill="url(#sf)"/>
   <circle cx="760" cy="360" r="120" fill="#FFD9A0"/>
   <g stroke="url(#sf2)" stroke-width="3" fill="none">
     <circle cx="760" cy="360" r="190"/><circle cx="760" cy="360" r="260"/><circle cx="760" cy="360" r="330"/>
   </g>
   <g stroke="#FFB27A" stroke-width="6" opacity="0.8">
     <path d="M0 700 H 1200"/><path d="M0 740 H 1200" opacity="0.5"/>
   </g>`,
);

// 11. Ink Marble - artistic
const inkMarble = doc(
  "#F4F1EA",
  `<filter id="marble" x="-20%" y="-20%" width="140%" height="140%">
     <feTurbulence type="fractalNoise" baseFrequency="0.004 0.009" numOctaves="4" seed="9" result="noise"/>
     <feDisplacementMap in="SourceGraphic" in2="noise" scale="160" xChannelSelector="R" yChannelSelector="G"/>
   </filter>`,
  `<g filter="url(#marble)">
     <rect x="-200" y="-200" width="1600" height="1200" fill="#F4F1EA"/>
     <path d="M-100 300 C 300 100, 500 500, 800 300 S 1200 100, 1400 260" stroke="#1C1C1C" stroke-width="36" fill="none"/>
     <path d="M-100 420 C 320 240, 560 620, 860 420 S 1220 240, 1400 380" stroke="#D98E55" stroke-width="14" fill="none"/>
     <path d="M-100 180 C 280 20, 480 380, 760 180 S 1180 0, 1400 140" stroke="#8C9A8E" stroke-width="8" fill="none"/>
   </g>`,
);

// 12. Terracotta Waves - artistic
const terracottaWaves = (() => {
  const waves: string[] = [];
  const colors = ["#D98E55", "#C96B43", "#8C3B2A", "#F2C99A"];
  for (let i = 0; i < 9; i++) {
    const y = 80 + i * 84;
    waves.push(
      `<path d="M-40 ${y} C 240 ${y - 70}, 340 ${y + 70}, 600 ${y} S 960 ${y - 70}, 1240 ${y}" stroke="${colors[i % colors.length]}" stroke-width="${16 - i}" fill="none" stroke-linecap="round"/>`,
    );
  }
  return doc("#F6EBDD", "", waves.join(""));
})();

// 13. Sahara Dunes - nature
const saharaDunes = (() => {
  const layers = ["#E8B26A", "#D98E55", "#B9663D", "#8C3B2A"];
  const paths = layers
    .map(
      (c, i) =>
        `<path d="M0 ${420 + i * 110} C 260 ${330 + i * 110}, 420 ${520 + i * 100}, 700 ${440 + i * 110} S 1040 ${340 + i * 100}, 1200 ${430 + i * 110} L1200 800 L0 800 Z" fill="${c}"/>`,
    )
    .join("");
  return doc("#F7E6C4", "", `<circle cx="300" cy="220" r="110" fill="#FFF4DC"/>
   <circle cx="300" cy="220" r="92" fill="#FFD9A0"/>${paths}
   <g stroke="#7A3F22" stroke-width="2" opacity="0.35">
     <path d="M120 610 q 60 -18 120 0"/><path d="M520 690 q 70 -20 140 0"/><path d="M880 600 q 60 -16 120 0"/>
   </g>`);
})();

// 14. Atlas Topo - nature
const atlasTopo = (() => {
  const r = rng(42);
  const lines: string[] = [];
  for (let i = 0; i < 26; i++) {
    const cx = 600 + (r() - 0.5) * 500;
    const cy = 400 + (r() - 0.5) * 300;
    const base = 40 + i * 22;
    const pts: string[] = [];
    for (let a = 0; a < 64; a++) {
      const angle = (a / 64) * Math.PI * 2;
      const wobble = 1 + Math.sin(angle * 3 + i) * 0.12 + Math.cos(angle * 5 + i * 0.7) * 0.07;
      const x = cx + Math.cos(angle) * base * wobble * 1.7;
      const y = cy + Math.sin(angle) * base * wobble;
      pts.push(`${a === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    lines.push(`<path d="${pts.join(" ")} Z" fill="none" stroke="#DCE5D8" stroke-width="1.6" opacity="${0.35 + (i % 5) * 0.1}"/>`);
  }
  return doc("#10231C", `${rg("atlas", [[0, "#1E3B2E"], [1, "#0B1712"]])}`, `<rect width="${W}" height="${H}" fill="url(#atlas)"/>${lines.join("")}<circle cx="600" cy="400" r="8" fill="#C6F135"/>`);
})();

// 15. Night Bloom - nature / dark
const nightBloom = (() => {
  const flowers: string[] = [];
  const r = rng(5);
  for (let i = 0; i < 7; i++) {
    const x = 150 + r() * 900;
    const y = 150 + r() * 500;
    const s = 0.6 + r() * 0.9;
    flowers.push(
      `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${i % 2 ? "#E8D5B5" : "#C6F135"}" stroke-width="2">
         <circle cx="0" cy="0" r="26"/>
         ${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-34" rx="14" ry="30" transform="rotate(${a})"/>`).join("")}
         <circle cx="0" cy="0" r="5" fill="${i % 2 ? "#E8D5B5" : "#C6F135"}"/>
       </g>`,
    );
  }
  return doc("#0A0F14", `${rg("nb", [[0, "#132028", 1], [1, "#070A0D", 1]], 0.3, 0.2)}`, `<rect width="${W}" height="${H}" fill="url(#nb)"/><circle cx="960" cy="160" r="70" fill="#F4F1EA" opacity="0.9"/><circle cx="990" cy="150" r="70" fill="#0A0F14"/>${flowers.join("")}`);
})();

// 16. Chrome Horizon - automotive
const chromeHorizon = doc(
  "#0E1013",
  `${lg("ch", [[0, "#3A424C"], [0.48, "#E6EBEF"], [0.52, "#7C8794"], [1, "#14181D"]], 0, 1)}
   ${lg("chline", [[0, "#C6F135", 0], [0.5, "#C6F135", 1], [1, "#C6F135", 0]])}`,
  `<rect width="${W}" height="${H}" fill="url(#ch)"/>
   <rect x="0" y="398" width="${W}" height="3" fill="url(#chline)"/>
   <path d="M120 620 H 1080 L 1000 500 H 200 Z" fill="#0E1013" opacity="0.85"/>
   <path d="M200 500 H 1000" stroke="#C6F135" stroke-width="2" opacity="0.6"/>
   <text x="120" y="720" font-family="Helvetica, Arial, sans-serif" font-size="20" letter-spacing="10" fill="#8A97A5">VELOCITY SERIES</text>`,
);

// 17. Turbo Grip - automotive / gaming
const turboGrip = (() => {
  const tread: string[] = [];
  for (let y = 0; y < H + 80; y += 80) {
    for (let x = 0; x < W + 160; x += 160) {
      tread.push(`<path d="M${x} ${y} l 70 0 l 30 40 l -70 0 Z" fill="#1A1D22"/>`);
      tread.push(`<path d="M${x + 80} ${y + 40} l 70 0 l 30 40 l -70 0 Z" fill="#262B33"/>`);
    }
  }
  return doc("#101216", "", tread.join("") + `<rect x="0" y="360" width="${W}" height="80" fill="#C6F135" opacity="0.9"/><text x="80" y="412" font-family="Helvetica, Arial, sans-serif" font-size="34" font-weight="bold" letter-spacing="18" fill="#101216">GRIP / TRACTION</text>`);
})();

// 18. Neon Drift - gaming
const neonDrift = (() => {
  const grid: string[] = [];
  for (let i = 0; i < 14; i++) grid.push(`<line x1="${600 + (i - 7) * 30}" y1="420" x2="${600 + (i - 7) * 260}" y2="800"/>`);
  for (let i = 0; i < 8; i++) grid.push(`<line x1="0" y1="${420 + i * i * 8}" x2="${W}" y2="${420 + i * i * 8}"/>`);
  return doc(
    "#0B0616",
    `${lg("nd1", [[0, "#FF2E88", 0], [1, "#FF2E88", 0.9]])}
     ${lg("nd2", [[0, "#18E0C0", 0], [1, "#18E0C0", 0.8]])}`,
    `<rect width="${W}" height="${H}" fill="#0B0616"/>
     <g stroke="#FF2E88" stroke-width="2" opacity="0.7">${grid.join("")}</g>
     <circle cx="600" cy="330" r="150" fill="none" stroke="url(#nd1)" stroke-width="4"/>
     <path d="M0 520 L 300 260 L 560 420 L 900 120 L 1200 380" stroke="url(#nd2)" stroke-width="4" fill="none"/>
     <g fill="#FF2E88" opacity="0.85"><rect x="80" y="120" width="240" height="10"/><rect x="80" y="150" width="130" height="10"/></g>`,
  );
})();

// 19. Pixel Dune - gaming / retro
const pixelDune = (() => {
  const r = rng(11);
  const cells: string[] = [];
  const size = 40;
  const palette = ["#1B1035", "#3C1E5C", "#7A2E6E", "#D9577A", "#F2A65A"];
  for (let y = 0; y < H / size; y++) {
    for (let x = 0; x < W / size; x++) {
      const d = Math.abs(y - 10) + r() * 4;
      const idx = Math.min(palette.length - 1, Math.floor(d / 3));
      if (r() > 0.18) cells.push(`<rect x="${x * size}" y="${y * size}" width="${size}" height="${size}" fill="${palette[idx]}"/>`);
    }
  }
  return doc("#1B1035", "", cells.join("") + `<circle cx="900" cy="160" r="80" fill="#FFE8B0"/>`);
})();

// 20. Manga Speed - anime-inspired ORIGINAL artwork (no characters)
const mangaSpeed = (() => {
  const r = rng(23);
  const lines: string[] = [];
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2;
    const len = 250 + r() * 700;
    lines.push(
      `<line x1="${600 + Math.cos(a) * 120}" y1="${380 + Math.sin(a) * 120}" x2="${600 + Math.cos(a) * len}" y2="${380 + Math.sin(a) * len}" stroke="#1C1C1C" stroke-width="${1 + r() * 3}" opacity="${0.25 + r() * 0.5}"/>`,
    );
  }
  const dots: string[] = [];
  for (let y = 40; y < H; y += 22) {
    for (let x = 40; x < W; x += 22) {
      if (x > 700 && x < 1160 && y > 400 && y < 760) dots.push(`<circle cx="${x}" cy="${y}" r="${2 + ((x + y) % 5)}" fill="#1C1C1C" opacity="0.5"/>`);
    }
  }
  return doc("#F4F1EA", "", lines.join("") + dots.join("") + `<rect x="48" y="48" width="1104" height="704" fill="none" stroke="#1C1C1C" stroke-width="6"/><rect x="700" y="400" width="460" height="360" fill="none" stroke="#1C1C1C" stroke-width="4"/>`);
})();

// 21. Orbit - space
const orbit = doc(
  "#070B18",
  `${rg("ob", [[0, "#2B4BFF", 0.8], [1, "#070B18", 0]])}
   ${lg("obp", [[0, "#FF8A3D"], [1, "#B0311D"]])}`,
  `<rect width="${W}" height="${H}" fill="#070B18"/>
   <circle cx="760" cy="360" r="330" fill="url(#ob)" opacity="0.7"/>
   <circle cx="760" cy="360" r="120" fill="url(#obp)"/>
   <ellipse cx="760" cy="360" rx="280" ry="70" fill="none" stroke="#E8D5B5" stroke-width="10" opacity="0.8" transform="rotate(-18 760 360)"/>
   <ellipse cx="760" cy="360" rx="330" ry="86" fill="none" stroke="#E8D5B5" stroke-width="2" opacity="0.5" transform="rotate(-18 760 360)"/>
   <g fill="#F4F1EA"><circle cx="180" cy="160" r="2"/><circle cx="320" cy="620" r="2.5"/><circle cx="1080" cy="680" r="2"/><circle cx="980" cy="120" r="1.5"/><circle cx="160" cy="420" r="1.5"/></g>`,
);

// 22. Deep Field - space
const deepField = (() => {
  const r = rng(99);
  const stars: string[] = [];
  for (let i = 0; i < 260; i++) {
    const s = r();
    stars.push(`<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(0.6 + s * 2.2).toFixed(2)}" fill="#F4F1EA" opacity="${(0.3 + s * 0.7).toFixed(2)}"/>`);
  }
  return doc(
    "#05070D",
    `${rg("df1", [[0, "#5B2EFF", 0.55], [1, "#5B2EFF", 0]])}
     ${rg("df2", [[0, "#18E0C0", 0.4], [1, "#18E0C0", 0]])}
     <filter id="dfb"><feGaussianBlur stdDeviation="60"/></filter>`,
    `<rect width="${W}" height="${H}" fill="#05070D"/>
     <circle cx="300" cy="260" r="320" fill="url(#df1)" filter="url(#dfb)"/>
     <circle cx="900" cy="560" r="300" fill="url(#df2)" filter="url(#dfb)"/>
     ${stars.join("")}`,
  );
})();

// 23. Carbon Weave - dark
const carbonWeave = (() => {
  return doc(
    "#0C0E11",
    `<pattern id="cw" width="48" height="48" patternUnits="userSpaceOnUse">
       <rect width="48" height="48" fill="#12151A"/>
       <rect x="0" y="0" width="24" height="24" fill="#1A1E25"/>
       <rect x="24" y="24" width="24" height="24" fill="#1A1E25"/>
       <rect x="24" y="0" width="24" height="24" fill="#0F1216"/>
       <rect x="0" y="24" width="24" height="24" fill="#0F1216"/>
     </pattern>
     ${lg("cwl", [[0, "#C6F135", 0], [0.5, "#C6F135", 0.9], [1, "#C6F135", 0]])}`,
    `<rect width="${W}" height="${H}" fill="url(#cw)"/>
     <rect x="0" y="390" width="${W}" height="2" fill="url(#cwl)"/>
     <text x="80" y="720" font-family="monospace" font-size="20" letter-spacing="12" fill="#4A5562">CARBON / MATTE</text>`,
  );
})();

// 24. Lime Circuit - tech / light
const limeCircuit = (() => {
  const r = rng(31);
  const traces: string[] = [];
  for (let i = 0; i < 20; i++) {
    const x = Math.floor(r() * 20) * 60;
    const y = Math.floor(r() * 13) * 60;
    traces.push(`<path d="M${x} ${y} h 120 v 60 h 120"/>`);
  }
  return doc("#F2F3EC", "", `<g stroke="#1E2A22" stroke-width="2.5" fill="none" stroke-linecap="square">${traces.join("")}</g>
    <g fill="#A8D400">${traces.map((_, i) => `<circle cx="${(i * 61) % W}" cy="${(i * 97) % H}" r="6"/>`).join("")}</g>
    <circle cx="980" cy="220" r="90" fill="#1E2A22"/><circle cx="980" cy="220" r="44" fill="#A8D400"/>`);
})();

// 25. Sakura Line - Japanese-art inspired ORIGINAL artwork
const sakuraLine = (() => {
  const r = rng(77);
  const blossoms: string[] = [];
  for (let i = 0; i < 15; i++) {
    const x = 100 + r() * 1000;
    const y = 70 + r() * 650;
    const s = 0.5 + r() * 0.9;
    const petals = [0, 72, 144, 216, 288]
      .map((a) => `<ellipse cx="0" cy="-13" rx="6.5" ry="13" transform="rotate(${a})"/>`)
      .join("");
    blossoms.push(
      `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s.toFixed(2)})" fill="#F2B8C6" opacity="${(0.7 + r() * 0.3).toFixed(2)}">${petals}<circle r="4" fill="#D98E55"/></g>`,
    );
  }
  return doc(
    "#F7F2EA",
    "",
    `<path d="M-20 660 C 220 570, 330 390, 560 360 S 900 240, 1220 120" stroke="#5C4632" stroke-width="7" fill="none" stroke-linecap="round"/>
     <path d="M420 402 C 470 342, 520 330, 566 296" stroke="#5C4632" stroke-width="4" fill="none" stroke-linecap="round"/>
     <path d="M760 300 C 820 350, 880 356, 940 390" stroke="#5C4632" stroke-width="3.5" fill="none" stroke-linecap="round"/>
     <circle cx="990" cy="640" r="160" fill="#E8D9C4" opacity="0.45"/>
     ${blossoms.join("")}`,
  );
})();

// 26. Cyber Circuit - cyberpunk-inspired ORIGINAL composition
const cyberCircuit = (() => {
  const r = rng(1337);
  const traces: string[] = [];
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(r() * 20) * 60;
    const y = Math.floor(r() * 13) * 60;
    traces.push(`<path d="M${x} ${y} h${60 + Math.floor(r() * 3) * 60} v60 h60"/>`);
  }
  return doc(
    "#0A0413",
    lg("cc1", [[0, "#FF2E88", 0.85], [1, "#18E0C0", 0.25]]),
    `<rect width="${W}" height="${H}" fill="#0A0413"/>
     <g stroke="url(#cc1)" stroke-width="2.4" fill="none" opacity="0.85">${traces.join("")}</g>
     <g fill="#18E0C0"><rect x="120" y="120" width="200" height="6"/><rect x="120" y="140" width="90" height="6"/></g>
     <g fill="#FF2E88" opacity="0.7"><rect x="760" y="560" width="300" height="4"/><rect x="820" y="578" width="160" height="4"/></g>
     <text x="70" y="742" font-family="monospace" font-size="26" letter-spacing="12" fill="#7A5CFF">CYBER / SYSTEM</text>`,
  );
})();

// 27. Horizon Line - minimal / light
const horizonLine = doc(
  "#F3EFE6",
  lg("hl", [[0, "#E9D7BE"], [1, "#F3EFE6"]]),
  `<rect y="472" width="${W}" height="${H - 472}" fill="url(#hl)"/>
   <line x1="80" y1="472" x2="1120" y2="472" stroke="#1C1C1C" stroke-width="2"/>
   <path d="M774 472 a86 86 0 0 1 172 0 Z" fill="#D98E55"/>
   <text x="80" y="120" font-family="Helvetica, Arial, sans-serif" font-size="24" letter-spacing="12" fill="#1C1C1C">HORIZON / 01</text>
   <circle cx="1120" cy="120" r="6" fill="#1C1C1C"/>`,
);

// 28. Cedar - nature / dark
const cedar = (() => {
  const r = rng(19);
  const tree = (x: number, y: number, s: number, c: string) =>
    `<g fill="${c}">
       <path d="M${x} ${y - 150 * s} l${-40 * s} ${56 * s} h${80 * s} Z"/>
       <path d="M${x} ${y - 108 * s} l${-31 * s} ${48 * s} h${62 * s} Z"/>
       <path d="M${x} ${y - 70 * s} l${-23 * s} ${40 * s} h${46 * s} Z"/>
       <rect x="${x - 3 * s}" y="${y - 32 * s}" width="${6 * s}" height="${34 * s}"/>
     </g>`;
  const trees: string[] = [];
  for (let i = 0; i < 8; i++) {
    const x = 90 + i * 145 + r() * 30;
    const s = 0.7 + r() * 0.8;
    trees.push(tree(x, 720 + r() * 30, s, i % 2 ? "#0B1F19" : "#123128"));
  }
  return doc(
    "#0B1F19",
    `${lg("cd", [[0, "#16382E"], [1, "#07130F"]])}${rg("moon", [[0, "#F4F1EA", 0.95], [1, "#F4F1EA", 0]])}`,
    `<rect width="${W}" height="${H}" fill="url(#cd)"/>
     <circle cx="930" cy="180" r="170" fill="url(#moon)"/>
     <circle cx="930" cy="180" r="74" fill="#F4F1EA" opacity="0.92"/>
     <g fill="#F4F1EA" opacity="0.6"><circle cx="180" cy="120" r="2"/><circle cx="340" cy="200" r="1.4"/><circle cx="520" cy="90" r="1.8"/><circle cx="700" cy="240" r="1.4"/></g>
     ${trees.join("")}`,
  );
})();

// 29. Medina Arches - artistic / cultural
const medinaArches = (() => {
  const arch = (x: number, y: number, w: number, h: number, stroke: string, inner: string) =>
    `<path d="M${x} ${y} v${-h + w / 2} a${w / 2} ${w / 2} 0 0 1 ${w} 0 v${h - w / 2}" fill="none" stroke="${stroke}" stroke-width="4"/>
     <path d="M${x + 18} ${y} v${-h + w / 2 + 18} a${w / 2 - 18} ${w / 2 - 18} 0 0 1 ${w - 36} 0 v${h - w / 2 - 18}" fill="${inner}" opacity="0.35"/>`;
  const arches = [0, 1, 2, 3].map((i) =>
    arch(120 + i * 250, 660, 170, i % 2 ? 300 : 380, "#8C3B2A", "#D98E55"),
  );
  return doc(
    "#F2E8D8",
    "",
    `<rect width="${W}" height="${H}" fill="#F2E8D8"/>
     <pattern id="ma-dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="1.2" fill="#8C3B2A" opacity="0.25"/></pattern>
     <rect width="${W}" height="${H}" fill="url(#ma-dots)"/>
     ${arches.join("")}
     <line x1="80" y1="680" x2="1120" y2="680" stroke="#8C3B2A" stroke-width="3"/>
     <text x="600" y="130" font-family="Helvetica, Arial, sans-serif" font-size="22" letter-spacing="16" text-anchor="middle" fill="#5C4632">MÉDINA</text>`,
  );
})();

// 30. Lime Pulse - tech / dark
const limePulse = (() => {
  const pts: string[] = [];
  for (let x = 0; x <= W; x += 20) {
    const y = 400 + Math.sin(x / 46) * (60 + Math.sin(x / 220) * 90);
    pts.push(`${x} ${y.toFixed(1)}`);
  }
  return doc(
    "#0A0D0A",
    `${lg("lp", [[0, "#C6F135"], [0.5, "#18E0C0"], [1, "#C6F135"]])}
     <pattern id="lp-dots" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="1" fill="#1E2A1E"/></pattern>`,
    `<rect width="${W}" height="${H}" fill="#0A0D0A"/>
     <rect width="${W}" height="${H}" fill="url(#lp-dots)"/>
     <polyline points="${pts.join(" ")}" fill="none" stroke="url(#lp)" stroke-width="7" stroke-linejoin="round"/>
     <polyline points="${pts.join(" ")}" fill="none" stroke="#C6F135" stroke-width="1.5" opacity="0.5" transform="translate(0 44)"/>
     <g fill="#C6F135"><rect x="80" y="80" width="130" height="8"/><rect x="80" y="100" width="60" height="8"/></g>
     <text x="80" y="740" font-family="monospace" font-size="22" letter-spacing="10" fill="#53703A">SIGNAL / LIME</text>`,
  );
})();

// 31. Noir Vinyl - minimal / dark
const noirVinyl = doc(
  "#0B0B0C",
  `${rg("nv", [[0, "#2A2A2D"], [0.75, "#141416"], [1, "#0B0B0C"]])}`,
  `<rect width="${W}" height="${H}" fill="#0B0B0C"/>
   <circle cx="780" cy="400" r="330" fill="url(#nv)"/>
   ${Array.from({ length: 18 }, (_, i) => `<circle cx="780" cy="400" r="${110 + i * 12}" fill="none" stroke="#1E1E21" stroke-width="1.4"/>`).join("")}
   <circle cx="780" cy="400" r="96" fill="#D98E55"/>
   <circle cx="780" cy="400" r="60" fill="#0B0B0C" opacity="0.25"/>
   <circle cx="780" cy="400" r="7" fill="#0B0B0C"/>
   <path d="M560 250 a 300 300 0 0 1 140 -120" stroke="#F4F1EA" stroke-width="2" opacity="0.25" fill="none"/>
   <text x="110" y="400" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="20" fill="#F4F1EA" opacity="0.8" transform="rotate(-90 110 400)">SIDE A · 33 RPM</text>`,
);

// 32. Solar Grid - geometric / warm
const solarGrid = (() => {
  const grid: string[] = [];
  for (let x = 0; x <= W; x += 80) grid.push(`<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`);
  for (let y = 0; y <= H; y += 80) grid.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`);
  return doc(
    "#F6EBDD",
    "",
    `<rect width="${W}" height="${H}" fill="#F6EBDD"/>
     <path d="M1200 0 A 520 520 0 0 0 680 520 L1200 520 Z" fill="#D98E55"/>
     <path d="M1200 0 A 360 360 0 0 0 840 360 L1200 360 Z" fill="#B9663D"/>
     <g stroke="#1C1C1C" stroke-width="0.7" opacity="0.35">${grid.join("")}</g>
     <g stroke="#1C1C1C" stroke-width="2.4" opacity="0.9"><line x1="0" y1="520" x2="1200" y2="520"/><line x1="680" y1="0" x2="680" y2="520"/></g>
     <rect x="80" y="600" width="150" height="14" fill="#1C1C1C"/>
     <rect x="80" y="628" width="90" height="14" fill="#1C1C1C"/>
     <text x="80" y="110" font-family="Helvetica, Arial, sans-serif" font-size="22" letter-spacing="12" fill="#1C1C1C">SOLAR GRID</text>`,
  );
})();

// 33. Koi Drift - anime-inspired ORIGINAL artwork
const koiDrift = (() => {
  const koi = (x: number, y: number, s: number, rot: number, body: string, fin: string) =>
    `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
       <path d="M0 0 C 70 -56, 200 -64, 260 0 C 200 64, 70 56, 0 0 Z" fill="${body}" opacity="0.75" stroke="#123A4A" stroke-width="2.5"/>
       <path d="M260 0 C 292 -36, 330 -44, 352 -16 C 330 16, 300 28, 260 0 Z" fill="${fin}" opacity="0.85" stroke="#123A4A" stroke-width="2.5"/>
       <circle cx="70" cy="-10" r="5" fill="#123A4A"/>
       <path d="M120 -30 q 30 18 30 30 q 0 12 -30 30" fill="none" stroke="#123A4A" stroke-width="2" opacity="0.6"/>
     </g>`;
  return doc(
    "#EAF2F1",
    `${lg("kd", [[0, "#DCEAEA"], [1, "#F4F8F7"]])}`,
    `<rect width="${W}" height="${H}" fill="url(#kd)"/>
     ${[0, 1, 2, 3].map((i) => `<circle cx="${300 + i * 60}" cy="${220 + i * 40}" r="${60 + i * 50}" fill="none" stroke="#123A4A" stroke-width="1.2" opacity="${0.35 - i * 0.06}"/>`).join("")}
     ${koi(430, 420, 1.15, -14, "#F2B8C6", "#E88FA8")}
     ${koi(760, 560, 0.8, 168, "#F7D9C4", "#E8B08C")}
     <g fill="#123A4A" opacity="0.5"><circle cx="1000" cy="180" r="4"/><circle cx="1050" cy="230" r="2.6"/><circle cx="980" cy="260" r="2"/></g>`,
  );
})();

// 34. Petrol Glitch - gaming / dark
const petrolGlitch = (() => {
  const r = rng(505);
  const bars: string[] = [];
  const colors = ["#18E0C0", "#FF2E88", "#2B4BFF", "#C6F135"];
  for (let i = 0; i < 40; i++) {
    const y = r() * H;
    const h = 2 + r() * 16;
    const x = r() * 500;
    const w = 200 + r() * 700;
    bars.push(`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${colors[Math.floor(r() * colors.length)]}" opacity="${(0.15 + r() * 0.5).toFixed(2)}"/>`);
  }
  return doc(
    "#080A12",
    `${lg("pg", [[0, "#18E0C0", 0.9], [1, "#2B4BFF", 0.2]])}`,
    `<rect width="${W}" height="${H}" fill="#080A12"/>
     ${bars.join("")}
     <g font-family="Helvetica, Arial, sans-serif" font-size="120" font-weight="bold" letter-spacing="8">
       <text x="104" y="452" fill="#FF2E88" opacity="0.7">GLITCH</text>
       <text x="96" y="440" fill="#18E0C0" opacity="0.7">GLITCH</text>
       <text x="100" y="446" fill="#F4F1EA">GLITCH</text>
     </g>
     <rect x="0" y="520" width="${W}" height="3" fill="url(#pg)"/>`,
  );
})();

// 35. Dune Line - artistic / light
const duneLine = doc(
  "#F6F1E7",
  "",
  `<rect width="${W}" height="${H}" fill="#F6F1E7"/>
   <circle cx="870" cy="250" r="120" fill="none" stroke="#D98E55" stroke-width="3"/>
   <path d="M-20 560 C 180 560, 220 420, 420 430 S 720 600, 900 520 S 1080 360, 1220 380" fill="none" stroke="#1C1C1C" stroke-width="3.5" stroke-linecap="round"/>
   <path d="M-20 640 C 220 640, 300 500, 520 520 S 820 680, 1000 600 S 1120 480, 1220 500" fill="none" stroke="#1C1C1C" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
   <circle cx="420" cy="430" r="5" fill="#D98E55"/>
   <text x="80" y="140" font-family="Helvetica, Arial, sans-serif" font-size="22" letter-spacing="14" fill="#1C1C1C">UNE SEULE LIGNE</text>
   <text x="80" y="740" font-family="Helvetica, Arial, sans-serif" font-size="16" letter-spacing="8" fill="#6E6A61">DUNE / SAHARA</text>`,
);

// 36. Atlas Bloom - nature / warm
const atlasBloom = (() => {
  const petals: string[] = [];
  const colors = ["#D98E55", "#C96B43", "#8C9A8E", "#E8C547", "#8C3B2A"];
  for (let i = 0; i < 14; i++) {
    const a = (360 / 14) * i;
    petals.push(
      `<ellipse cx="0" cy="-130" rx="52" ry="130" transform="rotate(${a})" fill="${colors[i % colors.length]}" opacity="0.55" stroke="#3D2A1C" stroke-width="2"/>`,
    );
  }
  return doc(
    "#F4EDE0",
    "",
    `<rect width="${W}" height="${H}" fill="#F4EDE0"/>
     <g transform="translate(600 400)">${petals.join("")}<circle r="72" fill="#1E2A22"/><circle r="30" fill="#C6F135"/></g>
     <circle cx="600" cy="400" r="300" fill="none" stroke="#3D2A1C" stroke-width="1.4" opacity="0.35"/>
     <circle cx="600" cy="400" r="340" fill="none" stroke="#3D2A1C" stroke-width="1" opacity="0.2"/>`,
  );
})();

// 37. Hero Mask - superhero-inspired ORIGINAL emblem (no character)
const heroMask = doc(
  "#0E0F12",
  rg("hm", [[0, "#C0392B", 0.75], [1, "#0E0F12", 0]]),
  `<rect width="${W}" height="${H}" fill="#0E0F12"/>
   <circle cx="600" cy="400" r="380" fill="url(#hm)"/>
   <g transform="translate(600 400)">
     <path d="M0 -150 C 110 -150 170 -60 150 40 C 130 140 60 190 0 190 C -60 190 -130 140 -150 40 C -170 -60 -110 -150 0 -150 Z" fill="#14161A" stroke="#C0392B" stroke-width="8"/>
     <path d="M-110 0 C -70 -52 -28 -52 -6 0 C -28 42 -70 42 -110 0 Z" fill="#C0392B"/>
     <path d="M110 0 C 70 -52 28 -52 6 0 C 28 42 70 42 110 0 Z" fill="#C0392B"/>
     <path d="M-16 112 L 0 132 L 16 112" stroke="#C0392B" stroke-width="6" fill="none"/>
     <path d="M-40 60 h80" stroke="#C0392B" stroke-width="3" opacity="0.6"/>
   </g>
   <g stroke="#C0392B" stroke-width="2" opacity="0.45"><path d="M40 700 H 320"/><path d="M880 120 H 1160"/><path d="M40 720 H 180"/></g>`,
);

// 38. Neon Samurai - anime-inspired ORIGINAL line art
const neonSamurai = doc(
  "#0B0714",
  `${lg("ns", [[0, "#FF2E88"], [1, "#FF8A3D"]])}
   <filter id="nsglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>`,
  `<rect width="${W}" height="${H}" fill="#0B0714"/>
   <circle cx="600" cy="330" r="205" fill="url(#ns)" opacity="0.85"/>
   <circle cx="600" cy="330" r="205" fill="url(#ns)" opacity="0.5" filter="url(#nsglow)"/>
   <g transform="translate(600 400)" fill="none" stroke="#F4F1EA" stroke-width="4" stroke-linejoin="round">
     <path d="M-150 20 C -150 -90 -80 -155 0 -155 C 80 -155 150 -90 150 20" fill="#0B0714"/>
     <path d="M-176 10 C -126 -55 -44 -72 0 -72 C 44 -72 126 -55 176 10"/>
     <path d="M-128 -95 C -64 -132 64 -132 128 -95"/>
     <path d="M-64 20 h128"/>
     <path d="M-34 20 v64 M 34 20 v64"/>
     <path d="M-176 10 l-34 52 M 176 10 l34 52"/>
     <path d="M-20 84 q 20 18 40 0"/>
   </g>
   <g stroke="#F4F1EA" opacity="0.22"><path d="M0 650 H 1200"/><path d="M0 664 H 1200"/></g>
   <text x="70" y="730" font-family="monospace" font-size="22" letter-spacing="12" fill="#FF8A3D" opacity="0.9">BUSHIDO / NEON</text>`,
);

// 39. Racing Livery - motorsport-inspired original graphics
const racingLivery = doc(
  "#F2EFE6",
  lg("rl", [[0, "#C0392B"], [1, "#7A2318"]]),
  `<rect width="${W}" height="${H}" fill="#F2EFE6"/>
   <path d="M0 0 H 420 L 250 ${H} H 0 Z" fill="#141414"/>
   <path d="M440 0 H 510 L 340 ${H} H 270 Z" fill="url(#rl)"/>
   <path d="M530 0 H 566 L 396 ${H} H 360 Z" fill="#C6F135"/>
   <g fill="#141414">
     <text x="70" y="190" font-family="Helvetica, Arial, sans-serif" font-size="150" font-weight="bold">27</text>
     <text x="76" y="226" font-family="Helvetica, Arial, sans-serif" font-size="22" letter-spacing="10">LAMSA RACING</text>
   </g>
   <g fill="#F2EFE6" opacity="0.85"><text x="70" y="720" font-family="Helvetica, Arial, sans-serif" font-size="18" letter-spacing="6">SÉRIE · PISTE</text></g>
   <circle cx="940" cy="560" r="110" fill="#141414" opacity="0.06"/>
   <circle cx="940" cy="560" r="70" fill="none" stroke="#141414" stroke-width="2" opacity="0.25"/>`,
);

// 40. Galaxy Tiger - anime-inspired ORIGINAL animal art
const galaxyTiger = (() => {
  const r = rng(333);
  const stars: string[] = [];
  for (let i = 0; i < 90; i++) {
    stars.push(
      `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H).toFixed(0)}" r="${(0.6 + r() * 1.8).toFixed(1)}" fill="#F4F1EA" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`,
    );
  }
  return doc(
    "#070B18",
    `${rg("gt", [[0, "#2B1B4D"], [1, "#070B18"]])}${rg("gta", [[0, "#18E0C0", 0.25], [1, "#18E0C0", 0]])}`,
    `<rect width="${W}" height="${H}" fill="url(#gt)"/>
     <circle cx="900" cy="240" r="300" fill="url(#gta)"/>
     ${stars.join("")}
     <g transform="translate(600 410)" fill="none" stroke="#F4F1EA" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
       <path d="M-120 -88 L -92 -152 L -38 -110" fill="#070B18"/>
       <path d="M120 -88 L 92 -152 L 38 -110" fill="#070B18"/>
       <path d="M-112 -66 C -146 -6 -122 66 -58 104 C -18 128 18 128 58 104 C 122 66 146 -6 112 -66 C 72 -108 -72 -108 -112 -66 Z" fill="#070B18"/>
       <path d="M-122 -20 L -88 -20 M -132 18 L -98 18 M -120 54 L -90 54" stroke-width="5"/>
       <path d="M122 -20 L 88 -20 M 132 18 L 98 18 M 120 54 L 90 54" stroke-width="5"/>
       <path d="M-60 -12 q 22 -16 44 0 q -22 14 -44 0 Z" fill="#18E0C0"/>
       <path d="M16 -12 q 22 -16 44 0 q -22 14 -44 0 Z" fill="#18E0C0"/>
       <path d="M-16 26 L 16 26 L 0 42 Z" fill="#F4F1EA"/>
       <path d="M-44 48 q 44 36 88 0"/>
       <path d="M0 42 v 22"/>
     </g>`,
  );
})();

// 41. Dragon Line - Japanese-inspired ORIGINAL line art
const dragonLine = doc(
  "#F4EFE4",
  "",
  `<rect width="${W}" height="${H}" fill="#F4EFE4"/>
   <circle cx="960" cy="210" r="150" fill="#C0392B" opacity="0.9"/>
   <path d="M80 640 C 240 680 300 500 200 440 C 100 380 160 240 300 270 C 440 300 430 130 610 150 C 760 166 800 310 940 310 C 1060 310 1070 190 1120 140" fill="none" stroke="#1C1C1C" stroke-width="7" stroke-linecap="round"/>
   <path d="M80 640 C 110 600 170 600 210 620" fill="none" stroke="#1C1C1C" stroke-width="5"/>
   <g fill="none" stroke="#1C1C1C" stroke-width="2.5" opacity="0.7">
     <path d="M250 300 q 30 -30 60 -6"/><path d="M330 250 q 34 -22 58 8"/><path d="M470 200 q 30 -26 62 0"/>
     <path d="M650 180 q 26 -30 60 -6"/><path d="M780 240 q 30 -24 62 4"/><path d="M880 300 q 28 -24 58 2"/>
   </g>
   <g transform="translate(1120 140)" fill="#F4EFE4" stroke="#1C1C1C" stroke-width="5">
     <circle r="30"/>
     <circle cx="-8" cy="-4" r="3" fill="#1C1C1C" stroke="none"/>
     <path d="M-22 -30 q -10 -26 8 -34 M 22 -30 q 10 -26 -8 -34" fill="none"/>
   </g>
   <g stroke="#1C1C1C" stroke-width="2" opacity="0.4" fill="none">
     <path d="M0 720 q 40 -18 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0"/>
   </g>`,
);

// 42. Anime Sky - anime-inspired ORIGINAL scenery
const animeSky = (() => {
  const r = rng(808);
  const clouds: string[] = [];
  for (let i = 0; i < 5; i++) {
    const x = 80 + r() * 1000;
    const y = 120 + r() * 300;
    const s = 0.6 + r();
    clouds.push(
      `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s.toFixed(2)})" fill="#FFF6EC" opacity="0.9"><ellipse cx="0" cy="0" rx="90" ry="26"/><ellipse cx="-40" cy="-14" rx="46" ry="24"/><ellipse cx="42" cy="-10" rx="52" ry="22"/></g>`,
    );
  }
  const dots: string[] = [];
  for (let y = 620; y < H; y += 16) {
    for (let x = 0; x < W; x += 16) {
      if ((x + y) % 32 === 0) dots.push(`<circle cx="${x}" cy="${y}" r="2.2" fill="#1C2A44" opacity="0.5"/>`);
    }
  }
  return doc(
    "#BFD8EA",
    lg("as", [[0, "#7FB2D9"], [0.55, "#BFD8EA"], [1, "#F6D7B8"]]),
    `<rect width="${W}" height="${H}" fill="url(#as)"/>
     <circle cx="300" cy="230" r="90" fill="#FFF1D6" opacity="0.95"/>
     <path d="M0 560 L 240 300 L 460 560 Z" fill="#5B7C9E" opacity="0.25"/>
     <path d="M400 560 L 700 260 L 1000 560 Z" fill="#5B7C9E" opacity="0.18"/>
     ${clouds.join("")}
     <g stroke="#1C2A44" stroke-width="2.4" opacity="0.8"><path d="M760 220 q 14 -12 28 0 q 14 -12 28 0"/><path d="M840 260 q 10 -9 20 0 q 10 -9 20 0"/></g>
     <g shape-rendering="crispEdges">${dots.join("")}</g>
     <text x="70" y="740" font-family="Helvetica, Arial, sans-serif" font-size="22" letter-spacing="10" fill="#1C2A44" opacity="0.6">SKY / MANGA</text>`,
  );
})();

// 43. Obsidian Silk - abstract luxury dark
const obsidianSilk = doc(
  "#0A0A0C",
  `${lg("os1", [[0, "#3A3A40", 0.9], [1, "#0A0A0C", 0]])}${lg("os2", [[0, "#C6F135", 0.25], [1, "#C6F135", 0]])}`,
  `<rect width="${W}" height="${H}" fill="#0A0A0C"/>
   ${[0, 1, 2, 3]
     .map(
       (i) =>
         `<path d="M-100 ${180 + i * 160} C 300 ${60 + i * 160}, 700 ${340 + i * 160}, 1300 ${140 + i * 160}" stroke="url(#os1)" stroke-width="${90 - i * 14}" fill="none" opacity="${0.8 - i * 0.15}"/>`,
     )
     .join("")}
   <path d="M-100 620 C 300 520, 700 720, 1300 540" stroke="url(#os2)" stroke-width="3" fill="none"/>`,
);

// 44. Liquid Chrome - abstract luxury
const liquidChrome = doc(
  "#101114",
  `${rg("lc1", [[0, "#F2F5F7"], [0.45, "#9AA6B2"], [1, "#1A1F26"]], 0.35, 0.3)}
   ${rg("lc2", [[0, "#E8EDF2"], [0.5, "#5C6B7A"], [1, "#0E1114"]], 0.7, 0.65)}`,
  `<rect width="${W}" height="${H}" fill="#101114"/>
   <path d="M120 520 C 180 260, 420 140, 640 260 C 820 360, 760 600, 540 660 C 340 710, 60 680, 120 520 Z" fill="url(#lc1)"/>
   <path d="M620 300 C 720 160, 980 160, 1060 320 C 1130 460, 1000 620, 820 600 C 660 580, 540 420, 620 300 Z" fill="url(#lc2)" opacity="0.9"/>
   <path d="M300 420 C 380 360, 520 380, 540 480" stroke="#ffffff" stroke-width="2" opacity="0.5" fill="none"/>`,
);

// 45. Emerald Depth - cinematic
const emeraldDepth = doc(
  "#04120D",
  `${rg("ed", [[0, "#1FA36B", 0.85], [0.55, "#0B4A31", 0.5], [1, "#04120D", 0]], 0.5, 0.2)}
   ${lg("edray", [[0, "#C6F135", 0.28], [1, "#C6F135", 0]])}`,
  `<rect width="${W}" height="${H}" fill="#04120D"/>
   <rect width="${W}" height="${H}" fill="url(#ed)"/>
   ${[0, 1, 2, 3, 4]
     .map(
       (i) =>
         `<path d="M600 0 L${600 + (i - 2) * 420} ${H}" stroke="url(#edray)" stroke-width="${2 + i}" opacity="0.5"/>`,
     )
     .join("")}
   <circle cx="600" cy="220" r="58" fill="#C6F135" opacity="0.9"/>
   <circle cx="600" cy="220" r="118" fill="none" stroke="#C6F135" opacity="0.25"/>`,
);

// 46. Ivory - minimal luxury
const ivory = doc(
  "#F5F0E6",
  lg("iv", [[0, "#FFFFFF", 0.9], [1, "#E9E1D2", 0.4]]),
  `<rect width="${W}" height="${H}" fill="url(#iv)"/>
   ${Array.from({ length: 16 }, (_, i) => `<circle cx="600" cy="760" r="${120 + i * 46}" fill="none" stroke="#D8CDBA" stroke-width="1.2" opacity="${0.7 - i * 0.035}"/>`).join("")}
   <rect x="70" y="70" width="120" height="10" fill="#101418"/>
   <rect x="70" y="92" width="70" height="10" fill="#101418"/>
   <text x="1130" y="730" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="18" letter-spacing="8" fill="#8A8070">IVOIRE / 01</text>`,
);

// 47-49. Motorsport liveries - ORIGINAL automotive graphics, no manufacturer logos
function motorsport(opts: { bg: string; a: string; b: string; c: string; p: string; number: string; label: string }) {
  return doc(
    opts.bg,
    `<pattern id="ms-carbon" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
       <rect width="18" height="18" fill="#14161A"/>
       <rect width="9" height="9" fill="#1D2126"/>
       <rect x="9" y="9" width="9" height="9" fill="#1D2126"/>
     </pattern>
     ${lg("ms-sheen", [[0, "#ffffff", 0.22], [0.4, "#ffffff", 0.02], [1, "#ffffff", 0]])}`,
    `<rect width="${W}" height="${H}" fill="${opts.bg}"/>
     <path d="M0 0 H520 L360 ${H} H0 Z" fill="url(#ms-carbon)"/>
     <path d="M540 0 H600 L440 ${H} H380 Z" fill="${opts.a}"/>
     <path d="M615 0 H650 L490 ${H} H455 Z" fill="${opts.b}"/>
     <path d="M665 0 H685 L525 ${H} H505 Z" fill="${opts.c}"/>
     <text x="64" y="220" font-family="Helvetica, Arial, sans-serif" font-size="170" font-weight="bold" fill="${opts.p}">${opts.number}</text>
     <text x="72" y="262" font-family="Helvetica, Arial, sans-serif" font-size="24" letter-spacing="12" fill="${opts.p}">${opts.label}</text>
     <g stroke="${opts.p}" stroke-width="1.6" opacity="0.35">
       <path d="M70 330 H330"/><path d="M70 346 H270"/><path d="M70 362 H300"/>
     </g>
     <path d="M760 0 L1120 0 L820 ${H} L460 ${H} Z" fill="url(#ms-sheen)"/>`,
  );
}

const motorsportLime = motorsport({ bg: "#F2EFE6", a: "#C6F135", b: "#101418", c: "#D98E55", p: "#101418", number: "02", label: "MOTORSPORT" });
const motorsportIce = motorsport({ bg: "#F4F6F5", a: "#8FB6D9", b: "#101418", c: "#C0392B", p: "#101418", number: "07", label: "SPEED SERIES" });
const motorsportNoir = motorsport({ bg: "#0B0C0E", a: "#C9A227", b: "#F4F1EA", c: "#5C6B7A", p: "#F4F1EA", number: "27", label: "MIDNIGHT GT" });

// 50. Asphalt GT - automotive / dark
const asphaltGT = (() => {
  const r = rng(88);
  const speckles: string[] = [];
  for (let i = 0; i < 380; i++) {
    speckles.push(
      `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H).toFixed(0)}" r="${(0.4 + r() * 1.6).toFixed(1)}" fill="${r() > 0.5 ? "#3A3F45" : "#1A1D21"}" opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`,
    );
  }
  return doc(
    "#14161A",
    lg("gtl", [[0, "#FFFFFF", 0.9], [1, "#FFFFFF", 0.15]]),
    `<rect width="${W}" height="${H}" fill="#14161A"/>
     ${speckles.join("")}
     <path d="M420 800 L560 0" stroke="url(#gtl)" stroke-width="10" opacity="0.8"/>
     <path d="M470 800 L610 0" stroke="#C6F135" stroke-width="3"/>
     <text x="70" y="720" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="14" fill="#F4F1EA">ASPHALT / GT</text>
     <circle cx="900" cy="300" r="110" fill="none" stroke="#C6F135" stroke-width="3" opacity="0.7"/>
     <circle cx="900" cy="300" r="70" fill="none" stroke="#F4F1EA" stroke-width="1.5" opacity="0.5"/>
     <circle cx="900" cy="300" r="10" fill="#C6F135"/>`,
  );
})();

// 51. Projector - automotive headlight abstraction
const projector = doc(
  "#050607",
  `${rg("hl1", [[0, "#EAF6FF", 0.95], [0.5, "#9CC7E8", 0.4], [1, "#050607", 0]])}
   ${lg("hl2", [[0, "#C6F135", 0.9], [1, "#C6F135", 0]])}`,
  `<rect width="${W}" height="${H}" fill="#050607"/>
   <g transform="translate(430 400)">
     <ellipse cx="0" cy="0" rx="190" ry="150" fill="#0B0F13" stroke="#1E262E" stroke-width="6"/>
     <circle cx="0" cy="0" r="120" fill="none" stroke="#2A343E" stroke-width="10"/>
     <circle cx="0" cy="0" r="86" fill="url(#hl1)"/>
     <circle cx="0" cy="0" r="40" fill="#F4FBFF"/>
     <path d="M-160 0 A 160 160 0 0 1 160 0" fill="none" stroke="#C6F135" stroke-width="3" opacity="0.8"/>
   </g>
   <path d="M640 330 L1200 200 L1200 600 L640 470 Z" fill="url(#hl2)" opacity="0.18"/>
   <text x="70" y="730" font-family="Helvetica, Arial, sans-serif" font-size="24" letter-spacing="14" fill="#8A97A5">PROJECTOR / 02</text>`,
);

// 52. Crimson Void - bold organic abstract (original)
const crimsonVoid = (() => {
  const r = rng(777);
  const tendrils: string[] = [];
  for (let i = 0; i < 70; i++) {
    const angle = r() * Math.PI * 2;
    const len = 240 + r() * 520;
    const x1 = 600 + Math.cos(angle) * 60;
    const y1 = 400 + Math.sin(angle) * 60;
    const x2 = 600 + Math.cos(angle + 0.22) * len;
    const y2 = 400 + Math.sin(angle + 0.22) * len;
    const mx = 600 + Math.cos(angle - 0.14) * len * 0.52;
    const my = 400 + Math.sin(angle - 0.14) * len * 0.52;
    tendrils.push(
      `<path d="M${x1.toFixed(0)} ${y1.toFixed(0)} Q ${mx.toFixed(0)} ${my.toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)}" stroke="${i % 3 ? "#C0161D" : "#E63946"}" stroke-width="${(1 + r() * 5).toFixed(1)}" fill="none" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`,
    );
  }
  return doc(
    "#120305",
    `${rg("cv", [[0, "#2A0508"], [0.5, "#120305"], [1, "#070102"]])}${rg("cvglow", [[0, "#E63946", 0.5], [1, "#E63946", 0]])}`,
    `<rect width="${W}" height="${H}" fill="url(#cv)"/>
     <rect width="${W}" height="${H}" fill="url(#cvglow)"/>
     ${tendrils.join("")}
     <circle cx="600" cy="400" r="90" fill="#050102"/>
     <circle cx="600" cy="400" r="142" fill="none" stroke="#E63946" stroke-width="1.5" opacity="0.4"/>`,
  );
})();

// 53. Ember Claw - dark ember slashes (original)
const emberClaw = doc(
  "#0A0705",
  lg("ec", [[0, "#FF8A3D", 0.9], [0.5, "#C0161D", 0.6], [1, "#0A0705", 0]]),
  `<rect width="${W}" height="${H}" fill="#0A0705"/>
   <g transform="rotate(-12 600 400)">
     ${[0, 1, 2, 3]
       .map(
         (i) =>
           `<path d="M${180 + i * 140} 760 C ${260 + i * 140} 480, ${300 + i * 140} 300, ${390 + i * 140} 60" stroke="url(#ec)" stroke-width="${36 - i * 5}" fill="none" stroke-linecap="round"/>`,
       )
       .join("")}
   </g>
   <circle cx="920" cy="210" r="130" fill="#C0161D" opacity="0.14"/>`,
);

// 54. Void Bloom - dark organic flower (original)
const voidBloom = (() => {
  const petals: string[] = [];
  const colors = ["#3B1D6E", "#5B2EFF", "#1B1030", "#8A5CFF"];
  for (let i = 0; i < 16; i++) {
    const angle = (360 / 16) * i;
    petals.push(
      `<ellipse cx="0" cy="-140" rx="46" ry="140" transform="rotate(${angle})" fill="${colors[i % colors.length]}" opacity="0.5" stroke="#0A0612" stroke-width="2"/>`,
    );
  }
  return doc(
    "#07040C",
    `${rg("vb", [[0, "#1B1030"], [1, "#07040C"]])}`,
    `<rect width="${W}" height="${H}" fill="url(#vb)"/>
     <g transform="translate(600 400)">${petals.join("")}<circle r="70" fill="#050208"/><circle r="26" fill="#C6F135"/></g>
     <circle cx="600" cy="400" r="320" fill="none" stroke="#5B2EFF" stroke-width="1" opacity="0.3"/>`,
  );
})();

// 55. Toxic Surge - gaming bolt (original)
const toxicSurge = doc(
  "#050805",
  `${lg("ts", [[0, "#C6F135", 0.95], [1, "#18E0C0", 0.15]])}
   ${rg("tsg", [[0, "#C6F135", 0.22], [1, "#C6F135", 0]])}`,
  `<rect width="${W}" height="${H}" fill="#050805"/>
   <rect width="${W}" height="${H}" fill="url(#tsg)"/>
   <g stroke="#0F1A0F" stroke-width="2" opacity="0.8">
     ${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${i * 70}" x2="${W}" y2="${i * 70 - 140}"/>`).join("")}
   </g>
   <path d="M520 60 L360 380 L500 380 L380 740 L720 300 L560 300 L680 60 Z" fill="url(#ts)" opacity="0.92"/>
   <path d="M520 60 L360 380 L500 380 L380 740 L720 300 L560 300 L680 60 Z" fill="none" stroke="#C6F135" stroke-width="2" opacity="0.7"/>
   <text x="70" y="730" font-family="monospace" font-size="24" letter-spacing="12" fill="#C6F135" opacity="0.65">SURGE / OVERCLOCK</text>`,
);

// 56. Night Raid - gaming HUD (original)
const nightRaid = (() => {
  const ridges: string[] = [];
  const r = rng(404);
  for (let i = 0; i < 5; i++) {
    const base = 640 - i * 60;
    let d = `M0 ${base}`;
    for (let x = 0; x <= W; x += 60) d += ` L${x} ${base - Math.abs(Math.sin(x / 160 + i)) * 120 - r() * 20}`;
    d += ` L${W} ${H} L0 ${H} Z`;
    ridges.push(`<path d="${d}" fill="${i % 2 ? "#0B120E" : "#101B14"}" stroke="#C6F135" stroke-opacity="${0.5 - i * 0.08}" stroke-width="1.2"/>`);
  }
  return doc(
    "#050806",
    `${rg("nr", [[0, "#12241A"], [1, "#050806"]])}`,
    `<rect width="${W}" height="${H}" fill="url(#nr)"/>
     ${ridges.join("")}
     <g stroke="#C6F135" fill="none" opacity="0.65">
       <circle cx="860" cy="210" r="80" stroke-width="1.4"/>
       <circle cx="860" cy="210" r="46" stroke-width="1.4" stroke-dasharray="6 5"/>
       <path d="M860 100 v40 M860 280 v40 M750 210 h40 M930 210 h40" stroke-width="1.6"/>
     </g>
     <g fill="#C6F135" font-family="monospace" font-size="16" opacity="0.7">
       <text x="70" y="90">RAID / 03</text><text x="70" y="112">SECTOR 7G</text>
     </g>
     <g fill="#E63946" opacity="0.8"><circle cx="1100" cy="120" r="6"/><text x="1040" y="126" font-family="monospace" font-size="13">REC</text></g>`,
  );
})();

export const DESIGN_SEEDS: DesignSeed[] = [
  { slug: "monolith", titleFr: "Monolith", titleAr: "مونوليث", titleEn: "Monolith", category: "minimal", palette: ["#F2EFE6", "#141414", "#C6F135"], tags: ["minimal", "light", "editorial"], svg: monolith, popularity: 82, basePrice: 2400, featured: true },
  { slug: "quiet-desert", titleFr: "Désert Calme", titleAr: "صحراء هادئة", titleEn: "Quiet Desert", category: "minimal", palette: ["#F7F1E5", "#E2703A", "#D9A97C"], tags: ["minimal", "light", "nature"], svg: quietDesert, popularity: 74, basePrice: 2400 },
  { slug: "paper-cut", titleFr: "Papier Découpé", titleAr: "ورق مقصوص", titleEn: "Paper Cut", category: "artistic", palette: ["#EFE9DC", "#3D5A45", "#D98E55"], tags: ["artistic", "light", "organic"], svg: paperCut, popularity: 61, basePrice: 2600 },
  { slug: "graphite-grid", titleFr: "Grille Graphite", titleAr: "شبكة الجرافيت", titleEn: "Graphite Grid", category: "tech", palette: ["#0B0E12", "#C6F135", "#1E2630"], tags: ["tech", "dark", "grid"], svg: graphiteGrid, popularity: 88, basePrice: 2600, featured: true },
  { slug: "circuit-bloom", titleFr: "Circuit Bloom", titleAr: "زهرة الدارة", titleEn: "Circuit Bloom", category: "tech", palette: ["#071824", "#18E0C0", "#1D7DFF"], tags: ["tech", "dark", "circuit"], svg: circuitBloom, popularity: 79, basePrice: 2600 },
  { slug: "hexa", titleFr: "Hexa", titleAr: "هيكسا", titleEn: "Hexa", category: "geometric", palette: ["#10151C", "#C6F135", "#39424F"], tags: ["geometric", "dark", "hexagon"], svg: hexa, popularity: 85, basePrice: 2800, featured: true },
  { slug: "casbah-geometry", titleFr: "Géométrie Casbah", titleAr: "زخرفة القصبة", titleEn: "Casbah Geometry", category: "geometric", palette: ["#1E2A38", "#E8D5B5", "#D98E55"], tags: ["geometric", "heritage", "dark"], svg: casbah, popularity: 70, basePrice: 2800 },
  { slug: "mint-check", titleFr: "Damier Menthe", titleAr: "مربعات النعناع", titleEn: "Mint Check", category: "geometric", palette: ["#F3EEE3", "#BFE3CE", "#0E3B2E"], tags: ["geometric", "light", "pattern"], svg: mintCheck, popularity: 58, basePrice: 2400 },
  { slug: "aurora-fold", titleFr: "Aurore", titleAr: "الشفق", titleEn: "Aurora Fold", category: "abstract", palette: ["#0A0F1E", "#5B2EFF", "#18E0C0"], tags: ["abstract", "dark", "gradient"], svg: aurora, popularity: 92, basePrice: 2800, featured: true },
  { slug: "solar-flare", titleFr: "Éruption Solaire", titleAr: "وهج الشمس", titleEn: "Solar Flare", category: "abstract", palette: ["#120B08", "#FF8A3D", "#FFD9A0"], tags: ["abstract", "dark", "warm"], svg: solarFlare, popularity: 77, basePrice: 2600 },
  { slug: "ink-marble", titleFr: "Marbre d'Encre", titleAr: "رخام الحبر", titleEn: "Ink Marble", category: "artistic", palette: ["#F4F1EA", "#1C1C1C", "#D98E55"], tags: ["artistic", "light", "marble"], svg: inkMarble, popularity: 68, basePrice: 3000 },
  { slug: "terracotta-waves", titleFr: "Vagues Terracotta", titleAr: "أمواج الطين", titleEn: "Terracotta Waves", category: "artistic", palette: ["#F6EBDD", "#D98E55", "#8C3B2A"], tags: ["artistic", "warm", "lines"], svg: terracottaWaves, popularity: 63, basePrice: 2600 },
  { slug: "sahara-dunes", titleFr: "Dunes du Sahara", titleAr: "كثبان الصحراء", titleEn: "Sahara Dunes", category: "nature", palette: ["#F7E6C4", "#E8B26A", "#8C3B2A"], tags: ["nature", "warm", "landscape"], svg: saharaDunes, popularity: 80, basePrice: 2600, featured: true },
  { slug: "atlas-topo", titleFr: "Atlas Topo", titleAr: "خرائط الأطلس", titleEn: "Atlas Topo", category: "nature", palette: ["#10231C", "#DCE5D8", "#C6F135"], tags: ["nature", "dark", "topography"], svg: atlasTopo, popularity: 72, basePrice: 2800 },
  { slug: "night-bloom", titleFr: "Floraison Nocturne", titleAr: "زهرة الليل", titleEn: "Night Bloom", category: "nature", palette: ["#0A0F14", "#E8D5B5", "#C6F135"], tags: ["nature", "dark", "floral"], svg: nightBloom, popularity: 66, basePrice: 2800 },
  { slug: "chrome-horizon", titleFr: "Horizon Chrome", titleAr: "أفق الكروم", titleEn: "Chrome Horizon", category: "automotive", palette: ["#0E1013", "#E6EBEF", "#C6F135"], tags: ["automotive", "dark", "metallic"], svg: chromeHorizon, popularity: 71, basePrice: 2800 },
  { slug: "turbo-grip", titleFr: "Turbo Grip", titleAr: "قبضة تيربو", titleEn: "Turbo Grip", category: "automotive", palette: ["#101216", "#C6F135", "#262B33"], tags: ["automotive", "dark", "tread"], svg: turboGrip, popularity: 59, basePrice: 2600 },
  { slug: "neon-drift", titleFr: "Neon Drift", titleAr: "نيون دريفت", titleEn: "Neon Drift", category: "gaming", palette: ["#0B0616", "#FF2E88", "#18E0C0"], tags: ["gaming", "dark", "neon"], svg: neonDrift, popularity: 90, basePrice: 2800, featured: true, active: false },
  { slug: "pixel-dune", titleFr: "Pixel Dune", titleAr: "بكسل دان", titleEn: "Pixel Dune", category: "gaming", palette: ["#1B1035", "#D9577A", "#F2A65A"], tags: ["gaming", "retro", "pixel"], svg: pixelDune, popularity: 64, basePrice: 2600, active: false },
  { slug: "manga-speed", titleFr: "Vitesse Manga", titleAr: "سرعة المانغا", titleEn: "Manga Speed", category: "anime", palette: ["#F4F1EA", "#1C1C1C", "#E8D5B5"], tags: ["anime-inspired", "original", "light"], svg: mangaSpeed, popularity: 75, basePrice: 2600 },
  { slug: "orbit", titleFr: "Orbite", titleAr: "المدار", titleEn: "Orbit", category: "space", palette: ["#070B18", "#2B4BFF", "#FF8A3D"], tags: ["space", "dark", "planet"], svg: orbit, popularity: 86, basePrice: 2800 },
  { slug: "deep-field", titleFr: "Champ Profond", titleAr: "الحقل العميق", titleEn: "Deep Field", category: "space", palette: ["#05070D", "#5B2EFF", "#18E0C0"], tags: ["space", "dark", "stars"], svg: deepField, popularity: 83, basePrice: 2800 },
  { slug: "carbon-weave", titleFr: "Tissage Carbone", titleAr: "نسيج الكربون", titleEn: "Carbon Weave", category: "tech", palette: ["#0C0E11", "#1A1E25", "#C6F135"], tags: ["tech", "dark", "carbon"], svg: carbonWeave, popularity: 78, basePrice: 2600 },
  { slug: "lime-circuit", titleFr: "Circuit Lime", titleAr: "دارة الليمون", titleEn: "Lime Circuit", category: "tech", palette: ["#F2F3EC", "#A8D400", "#1E2A22"], tags: ["tech", "light", "circuit"], svg: limeCircuit, popularity: 69, basePrice: 2600 },
  { slug: "sakura-line", titleFr: "Ligne Sakura", titleAr: "خط الساكورا", titleEn: "Sakura Line", category: "artistic", palette: ["#F7F2EA", "#F2B8C6", "#5C4632"], tags: ["japanese-inspired", "floral", "light", "original"], svg: sakuraLine, popularity: 73, basePrice: 2800 },
  { slug: "cyber-circuit", titleFr: "Cyber Circuit", titleAr: "دارة سايبر", titleEn: "Cyber Circuit", category: "tech", palette: ["#0A0413", "#FF2E88", "#18E0C0"], tags: ["cyberpunk", "circuit", "dark"], svg: cyberCircuit, popularity: 76, basePrice: 2800 },
  { slug: "horizon-line", titleFr: "Ligne d'Horizon", titleAr: "خط الأفق", titleEn: "Horizon Line", category: "minimal", palette: ["#F3EFE6", "#E9D7BE", "#D98E55"], tags: ["minimal", "light", "landscape"], svg: horizonLine, popularity: 67, basePrice: 2400 },
  { slug: "cedar", titleFr: "Cèdre", titleAr: "غابة الأرز", titleEn: "Cedar", category: "nature", palette: ["#0B1F19", "#16382E", "#F4F1EA"], tags: ["nature", "dark", "forest"], svg: cedar, popularity: 65, basePrice: 2800 },
  { slug: "medina-arches", titleFr: "Arches de la Médina", titleAr: "أقواس المدينة", titleEn: "Medina Arches", category: "artistic", palette: ["#F2E8D8", "#8C3B2A", "#D98E55"], tags: ["heritage", "warm", "architecture"], svg: medinaArches, popularity: 72, basePrice: 2800 },
  { slug: "lime-pulse", titleFr: "Impulsion Lime", titleAr: "نبض الليمون", titleEn: "Lime Pulse", category: "tech", palette: ["#0A0D0A", "#C6F135", "#18E0C0"], tags: ["tech", "dark", "wave"], svg: limePulse, popularity: 81, basePrice: 2600 },
  { slug: "noir-vinyl", titleFr: "Vinyle Noir", titleAr: "أسطوانة سوداء", titleEn: "Noir Vinyl", category: "minimal", palette: ["#0B0B0C", "#D98E55", "#F4F1EA"], tags: ["minimal", "dark", "music"], svg: noirVinyl, popularity: 70, basePrice: 2400 },
  { slug: "solar-grid", titleFr: "Grille Solaire", titleAr: "شبكة الشمس", titleEn: "Solar Grid", category: "geometric", palette: ["#F6EBDD", "#D98E55", "#B9663D"], tags: ["geometric", "warm", "grid"], svg: solarGrid, popularity: 74, basePrice: 2600 },
  { slug: "koi-drift", titleFr: "Dérive Koi", titleAr: "رقصة الكوي", titleEn: "Koi Drift", category: "anime", palette: ["#EAF2F1", "#F2B8C6", "#123A4A"], tags: ["anime-inspired", "original", "light", "japanese-inspired"], svg: koiDrift, popularity: 79, basePrice: 2800 },
  { slug: "petrol-glitch", titleFr: "Glitch Pétrole", titleAr: "غليتش", titleEn: "Petrol Glitch", category: "gaming", palette: ["#080A12", "#18E0C0", "#FF2E88"], tags: ["gaming", "dark", "glitch"], svg: petrolGlitch, popularity: 84, basePrice: 2800, active: false },
  { slug: "dune-line", titleFr: "Ligne de Dune", titleAr: "خط الكثبان", titleEn: "Dune Line", category: "artistic", palette: ["#F6F1E7", "#1C1C1C", "#D98E55"], tags: ["artistic", "light", "line"], svg: duneLine, popularity: 62, basePrice: 2400 },
  { slug: "atlas-bloom", titleFr: "Floraison Atlas", titleAr: "زهرة الأطلس", titleEn: "Atlas Bloom", category: "nature", palette: ["#F4EDE0", "#D98E55", "#1E2A22"], tags: ["nature", "warm", "floral"], svg: atlasBloom, popularity: 68, basePrice: 2800 },
  { slug: "hero-mask", titleFr: "Masque Héro", titleAr: "قناع البطل", titleEn: "Hero Mask", category: "artistic", palette: ["#0E0F12", "#C0392B", "#14161A"], tags: ["superhero-inspired", "original", "dark"], svg: heroMask, popularity: 87, basePrice: 2800, featured: true },
  { slug: "neon-samurai", titleFr: "Samouraï Néon", titleAr: "الساموراي النيوني", titleEn: "Neon Samurai", category: "anime", palette: ["#0B0714", "#FF2E88", "#FF8A3D"], tags: ["anime-inspired", "original", "dark", "japanese-inspired"], svg: neonSamurai, popularity: 89, basePrice: 2800, featured: true },
  { slug: "racing-livery", titleFr: "Livrée Racing", titleAr: "طلاء السباق", titleEn: "Racing Livery", category: "automotive", palette: ["#F2EFE6", "#141414", "#C0392B"], tags: ["motorsport", "racing", "bold"], svg: racingLivery, popularity: 78, basePrice: 2800 },
  { slug: "galaxy-tiger", titleFr: "Tigre Galaxie", titleAr: "نمر المجرة", titleEn: "Galaxy Tiger", category: "anime", palette: ["#070B18", "#18E0C0", "#2B1B4D"], tags: ["anime-inspired", "original", "dark", "animal"], svg: galaxyTiger, popularity: 86, basePrice: 2800 },
  { slug: "dragon-line", titleFr: "Ligne de Dragon", titleAr: "خط التنين", titleEn: "Dragon Line", category: "artistic", palette: ["#F4EFE4", "#1C1C1C", "#C0392B"], tags: ["japanese-inspired", "original", "light", "line"], svg: dragonLine, popularity: 76, basePrice: 2800 },
  { slug: "anime-sky", titleFr: "Ciel Manga", titleAr: "سماء المانغا", titleEn: "Anime Sky", category: "anime", palette: ["#BFD8EA", "#FFF6EC", "#1C2A44"], tags: ["anime-inspired", "original", "light", "sky"], svg: animeSky, popularity: 74, basePrice: 2600 },
  { slug: "obsidian-silk", titleFr: "Soie Obsidienne", titleAr: "حرير أوبسيديان", titleEn: "Obsidian Silk", category: "abstract", palette: ["#0A0A0C", "#3A3A40", "#C6F135"], tags: ["abstract", "dark", "luxury", "silk"], svg: obsidianSilk, popularity: 84, basePrice: 3000, featured: true },
  { slug: "liquid-chrome", titleFr: "Chrome Liquide", titleAr: "كروم سائل", titleEn: "Liquid Chrome", category: "abstract", palette: ["#101114", "#9AA6B2", "#E8EDF2"], tags: ["abstract", "dark", "metallic", "luxury"], svg: liquidChrome, popularity: 85, basePrice: 3000 },
  { slug: "emerald-depth", titleFr: "Profondeur Émeraude", titleAr: "عمق الزمرد", titleEn: "Emerald Depth", category: "abstract", palette: ["#04120D", "#1FA36B", "#C6F135"], tags: ["abstract", "dark", "cinematic", "glow"], svg: emeraldDepth, popularity: 82, basePrice: 3000 },
  { slug: "ivoire", titleFr: "Ivoire", titleAr: "عاج", titleEn: "Ivory", category: "minimal", palette: ["#F5F0E6", "#D8CDBA", "#101418"], tags: ["minimal", "light", "luxury"], svg: ivory, popularity: 71, basePrice: 2600 },
  { slug: "motorsport-lime", titleFr: "Livrée Motorsport", titleAr: "طلاء موتورسبورت", titleEn: "Motorsport Livery", category: "automotive", palette: ["#F2EFE6", "#C6F135", "#101418"], tags: ["motorsport", "racing", "light", "carbon"], svg: motorsportLime, popularity: 83, basePrice: 2900, featured: true },
  { slug: "ice-speed", titleFr: "Vitesse Glacée", titleAr: "سرعة باردة", titleEn: "Ice Speed", category: "automotive", palette: ["#F4F6F5", "#8FB6D9", "#C0392B"], tags: ["motorsport", "racing", "light"], svg: motorsportIce, popularity: 79, basePrice: 2800 },
  { slug: "midnight-gt", titleFr: "GT de Minuit", titleAr: "جي تي منتصف الليل", titleEn: "Midnight GT", category: "automotive", palette: ["#0B0C0E", "#C9A227", "#F4F1EA"], tags: ["motorsport", "racing", "dark", "luxury"], svg: motorsportNoir, popularity: 81, basePrice: 2900 },
  { slug: "asphalt-gt", titleFr: "Asphalte GT", titleAr: "أسفلت GT", titleEn: "Asphalt GT", category: "automotive", palette: ["#14161A", "#C6F135", "#F4F1EA"], tags: ["automotive", "dark", "street"], svg: asphaltGT, popularity: 77, basePrice: 2700 },
  { slug: "projector", titleFr: "Projecteur", titleAr: "المصباح الأمامي", titleEn: "Projector", category: "automotive", palette: ["#050607", "#9CC7E8", "#C6F135"], tags: ["automotive", "dark", "headlight"], svg: projector, popularity: 75, basePrice: 2700 },
  { slug: "crimson-void", titleFr: "Vortex Cramoisi", titleAr: "الدوامة القرمزية", titleEn: "Crimson Void", category: "abstract", palette: ["#120305", "#C0161D", "#E63946"], tags: ["abstract", "dark", "organic", "bold"], svg: crimsonVoid, popularity: 88, basePrice: 3000, featured: true },
  { slug: "ember-claw", titleFr: "Griffe de Braise", titleAr: "مخلب الجمر", titleEn: "Ember Claw", category: "artistic", palette: ["#0A0705", "#FF8A3D", "#C0161D"], tags: ["artistic", "dark", "ember"], svg: emberClaw, popularity: 80, basePrice: 2900 },
  { slug: "void-bloom", titleFr: "Fleur du Vide", titleAr: "زهرة العدم", titleEn: "Void Bloom", category: "abstract", palette: ["#07040C", "#5B2EFF", "#C6F135"], tags: ["abstract", "dark", "organic", "glow"], svg: voidBloom, popularity: 79, basePrice: 2900 },
  { slug: "toxic-surge", titleFr: "Décharge Toxique", titleAr: "التفريغ السام", titleEn: "Toxic Surge", category: "gaming", palette: ["#050805", "#C6F135", "#18E0C0"], tags: ["gaming", "dark", "bolt", "lime"], svg: toxicSurge, popularity: 83, basePrice: 2800 },
  { slug: "night-raid", titleFr: "Raid Nocturne", titleAr: "الغارة الليلية", titleEn: "Night Raid", category: "gaming", palette: ["#050806", "#C6F135", "#12241A"], tags: ["gaming", "dark", "hud"], svg: nightRaid, popularity: 81, basePrice: 2800 },
];
