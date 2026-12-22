import type { ArtworkMeta } from "./print";

// Minimal binary header parsing - no image library required.
// Reads only the metadata needed for print preflight.

export function readImageMeta(buffer: Buffer, mime: string): ArtworkMeta {
  const sizeBytes = buffer.length;
  if (buffer.toString("latin1", 0, 8) === "\x89PNG\r\n\x1a\n") {
    const widthPx = buffer.readUInt32BE(16);
    const heightPx = buffer.readUInt32BE(20);
    const colorType = buffer[25];
    const hasAlpha = colorType === 4 || colorType === 6 || buffer.includes(Buffer.from("tRNS"));
    return { kind: "png", mime: "image/png", widthPx, heightPx, hasAlpha, sizeBytes };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    const dims = jpegSize(buffer);
    return { kind: "jpeg", mime: "image/jpeg", widthPx: dims?.[0] ?? null, heightPx: dims?.[1] ?? null, hasAlpha: false, sizeBytes };
  }
  if (buffer.toString("latin1", 0, 4) === "II*\0" || buffer.toString("latin1", 0, 4) === "MM\0*") {
    const dims = tiffSize(buffer);
    return { kind: "tiff", mime: "image/tiff", widthPx: dims?.[0] ?? null, heightPx: dims?.[1] ?? null, hasAlpha: false, sizeBytes };
  }
  if (buffer.toString("latin1", 0, 5) === "%PDF-") {
    const text = buffer.toString("latin1");
    const box = text.match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/);
    let intrinsicWidthMm: number | null = null;
    let intrinsicHeightMm: number | null = null;
    if (box) {
      intrinsicWidthMm = (parseFloat(box[3]) - parseFloat(box[1])) * 0.352778;
      intrinsicHeightMm = (parseFloat(box[4]) - parseFloat(box[2])) * 0.352778;
    }
    return { kind: "pdf", mime: "application/pdf", widthPx: null, heightPx: null, hasAlpha: false, sizeBytes, intrinsicWidthMm, intrinsicHeightMm };
  }
  if (buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP") {
    return { kind: "webp", mime: "image/webp", widthPx: null, heightPx: null, hasAlpha: false, sizeBytes };
  }
  const text = buffer.toString("utf8", 0, Math.min(buffer.length, 4096)).trimStart();
  if (text.startsWith("<svg") || (text.startsWith("<?xml") && text.includes("<svg"))) {
    const full = buffer.toString("utf8");
    const wAttr = full.match(/<svg[^>]*\swidth=["']([\d.]+)(mm|cm|in|px)?["']/);
    const hAttr = full.match(/<svg[^>]*\sheight=["']([\d.]+)(mm|cm|in|px)?["']/);
    let intrinsicWidthMm: number | null = null;
    let intrinsicHeightMm: number | null = null;
    if (wAttr) intrinsicWidthMm = svgUnitToMm(parseFloat(wAttr[1]), wAttr[2]);
    if (hAttr) intrinsicHeightMm = svgUnitToMm(parseFloat(hAttr[1]), hAttr[2]);
    return { kind: "svg", mime: mime || "image/svg+xml", widthPx: null, heightPx: null, hasAlpha: full.includes("opacity") || full.includes("fill-opacity"), sizeBytes, intrinsicWidthMm, intrinsicHeightMm };
  }
  return { kind: "unknown", mime, widthPx: null, heightPx: null, hasAlpha: false, sizeBytes };
}

function svgUnitToMm(value: number, unit?: string): number {
  switch (unit) {
    case "cm":
      return value * 10;
    case "in":
      return value * 25.4;
    case "px":
      return (value / 96) * 25.4;
    default:
      return value;
  }
}

function jpegSize(buf: Buffer): [number, number] | null {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}

function tiffSize(buf: Buffer): [number, number] | null {
  const le = buf.toString("latin1", 0, 2) === "II";
  const read16 = (o: number) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
  const read32 = (o: number) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
  const ifdOffset = read32(4);
  if (!ifdOffset || ifdOffset >= buf.length) return null;
  const count = read16(ifdOffset);
  let width: number | null = null;
  let height: number | null = null;
  for (let i = 0; i < count; i++) {
    const entry = ifdOffset + 2 + i * 12;
    if (entry + 12 > buf.length) break;
    const tag = read16(entry);
    const type = read16(entry + 2);
    const value = type === 3 ? read16(entry + 8) : read32(entry + 8);
    if (tag === 256) width = value;
    if (tag === 257) height = value;
  }
  return width && height ? [width, height] : null;
}
