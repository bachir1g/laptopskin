import localFont from "next/font/local";

export const inter = localFont({
  src: [{ path: "./fonts/Inter-latin.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-latin",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "Arial"],
});

export const cairo = localFont({
  src: [{ path: "./fonts/Cairo-arabic.woff2", weight: "200 1000", style: "normal" }],
  variable: "--font-arabic",
  display: "swap",
  fallback: ["Tahoma", "Arial"],
});
