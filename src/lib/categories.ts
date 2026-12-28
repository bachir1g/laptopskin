export const CATEGORY_COLORS: Record<string, string> = {
  cyber: "#18E0C0",
  anime: "#F2B8C6",
  minimal: "#E8E2D6",
  geometry: "#FF4D2E",
  gaming: "#FF2E88",
  dark: "#1B1030",
  nature: "#3D5A45",
  luxury: "#C9A227",
  algerian: "#0E7C66",
  comics: "#D7263D",
  series: "#2F5D8A",
  custom: "#C6F135",
};

export const COLLECTION_KEYS = [
  "cyber",
  "anime",
  "minimal",
  "geometry",
  "gaming",
  "dark",
  "nature",
  "luxury",
  "algerian",
] as const;

export const COVERAGE_LABEL_KEYS: Record<string, string> = {
  top_lid: "top_lid",
  palm_rest: "palm_rest",
  trackpad: "trackpad",
  keyboard_deck: "keyboard_deck",
  bottom_cover: "bottom_cover",
  full: "full",
};
