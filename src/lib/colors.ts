export type ColorFamily =
  | "dark"
  | "light"
  | "green"
  | "lime"
  | "blue"
  | "purple"
  | "pink"
  | "orange"
  | "red"
  | "yellow"
  | "teal"
  | "neutral";

export const COLOR_ORDER: ColorFamily[] = [
  "dark",
  "light",
  "neutral",
  "green",
  "lime",
  "teal",
  "blue",
  "purple",
  "pink",
  "red",
  "orange",
  "yellow",
];

export const COLOR_LABELS: Record<ColorFamily, { fr: string; ar: string; en: string }> = {
  dark: { fr: "Sombre", ar: "داكن", en: "Dark" },
  light: { fr: "Clair", ar: "فاتح", en: "Light" },
  green: { fr: "Vert", ar: "أخضر", en: "Green" },
  lime: { fr: "Lime", ar: "ليموني", en: "Lime" },
  blue: { fr: "Bleu", ar: "أزرق", en: "Blue" },
  purple: { fr: "Violet", ar: "بنفسجي", en: "Purple" },
  pink: { fr: "Rose", ar: "وردي", en: "Pink" },
  orange: { fr: "Orange", ar: "برتقالي", en: "Orange" },
  red: { fr: "Rouge", ar: "أحمر", en: "Red" },
  yellow: { fr: "Jaune", ar: "أصفر", en: "Yellow" },
  teal: { fr: "Turquoise", ar: "فيروزي", en: "Teal" },
  neutral: { fr: "Neutre", ar: "محايد", en: "Neutral" },
};

export const COLOR_SWATCH: Record<ColorFamily, string> = {
  dark: "#1A1F26",
  light: "#F2EEE4",
  green: "#3D5A45",
  lime: "#C6F135",
  blue: "#2B4BFF",
  purple: "#5B2EFF",
  pink: "#FF2E88",
  orange: "#D98E55",
  red: "#C0392B",
  yellow: "#E8C547",
  teal: "#18E0C0",
  neutral: "#A8A296",
};

function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const m = hex.replace("#", "").match(/^[0-9a-f]{6}$/i);
  if (!m) return null;
  const r = parseInt(m[0].slice(0, 2), 16) / 255;
  const g = parseInt(m[0].slice(2, 4), 16) / 255;
  const b = parseInt(m[0].slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
}

export function colorFamilies(hexes: string[]): ColorFamily[] {
  const set = new Set<ColorFamily>();
  for (const hex of hexes) {
    const hsl = hexToHsl(hex);
    if (!hsl) continue;
    const { h, s, l } = hsl;
    if (l > 0.88) set.add("light");
    else if (l < 0.16) set.add("dark");
    else if (s < 0.1) set.add("neutral");
    else if (h < 15 || h >= 340) set.add("red");
    else if (h < 40) set.add("orange");
    else if (h < 62) set.add("yellow");
    else if (h < 92) set.add(s > 0.45 ? "lime" : "green");
    else if (h < 165) set.add("green");
    else if (h < 200) set.add("teal");
    else if (h < 250) set.add("blue");
    else if (h < 310) set.add("purple");
    else set.add("pink");
  }
  return [...set];
}
