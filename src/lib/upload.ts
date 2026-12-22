export const UPLOAD_ALLOWED = new Map<string, string>([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/svg+xml", "svg"],
  ["application/pdf", "pdf"],
  ["image/tiff", "tiff"],
]);

export const UPLOAD_MAX_SIZE = 15 * 1024 * 1024;

export function isSvgSafe(svg: string): boolean {
  if (/<\s*(script|foreignObject|iframe|object|embed|audio|video)\b/i.test(svg)) return false;
  if (/\son[a-z]+\s*=/i.test(svg)) return false;
  if (/javascript\s*:/i.test(svg)) return false;
  if (/href\s*=\s*["']?\s*(https?:|\/\/)/i.test(svg)) return false;
  if (/url\(\s*["']?\s*(https?:|\/\/)/i.test(svg)) return false;
  return true;
}
