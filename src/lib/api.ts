import { NextRequest, NextResponse } from "next/server";

export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const hosts = new Set<string>([req.nextUrl.host.toLowerCase()]);
    const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    if (forwardedHost) hosts.add(forwardedHost.toLowerCase());
    const host = req.headers.get("host")?.trim();
    if (host) hosts.add(host.toLowerCase());
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (site) {
      try {
        hosts.add(new URL(site).host.toLowerCase());
      } catch {
        // ignore malformed site URL
      }
    }
    return hosts.has(originHost);
  } catch {
    return false;
  }
}

export function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}

export function jsonError(status: number, error: string, field?: string): NextResponse {
  return NextResponse.json({ ok: false, error, ...(field ? { field } : {}) }, { status });
}
