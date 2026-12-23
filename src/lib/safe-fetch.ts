import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

// Network guard for admin-provided image URLs (prevents SSRF to internal services).

const PRIVATE_V4 = [
  /^10\./,
  /^127\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^0\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
];

export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) return PRIVATE_V4.some((re) => re.test(ip));
  const v6 = ip.toLowerCase();
  return (
    v6 === "::1" ||
    v6 === "::" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe80") ||
    v6.startsWith("::ffff:127") ||
    v6.startsWith("::ffff:10") ||
    v6.startsWith("::ffff:192.168")
  );
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ImportError("invalid_url");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new ImportError("invalid_url");
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new ImportError("invalid_url");
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw new ImportError("invalid_url");
    return url;
  }
  let addresses: { address: string }[];
  try {
    addresses = await lookup(host, { all: true });
  } catch {
    throw new ImportError("download_failed");
  }
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) throw new ImportError("invalid_url");
  return url;
}

export class ImportError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

const MAX_DOWNLOAD = 10 * 1024 * 1024;

export async function fetchImageFromUrl(
  raw: string,
): Promise<{ buffer: Buffer; contentType: string; finalUrl: string }> {
  let url = await assertPublicUrl(raw);
  for (let hop = 0; hop < 4; hop++) {
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(10_000),
        headers: { "User-Agent": "LamsaImport/1.0", Accept: "image/*" },
      });
    } catch {
      throw new ImportError("download_failed");
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new ImportError("invalid_url");
      url = await assertPublicUrl(new URL(location, url).toString());
      continue;
    }
    if (!res.ok) throw new ImportError("download_failed");
    const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const length = Number(res.headers.get("content-length") ?? 0);
    if (length > MAX_DOWNLOAD) throw new ImportError("file_too_large");
    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_DOWNLOAD) throw new ImportError("file_too_large");
    return { buffer: Buffer.from(arrayBuffer), contentType, finalUrl: url.toString() };
  }
  throw new ImportError("too_many_redirects");
}
