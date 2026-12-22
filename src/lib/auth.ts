import { cookies } from "next/headers";
import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";

const ADMIN_COOKIE = "lamsa_admin";
const CUSTOMER_COOKIE = "lamsa_customer";
const SESSION_DAYS = 7;

function secret(): string {
  return process.env.AUTH_SECRET || "dev-only-insecure-secret-change-in-production";
}

export type Session = { kind: "admin" | "customer"; id: number; exp: number; name?: string; phone?: string };

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

export function signSession(session: Session): string {
  const payload = b64url(JSON.stringify(session));
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyToken(token: string | undefined | null): Session | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest();
  let given: Buffer;
  try {
    given = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (!session.exp || session.exp < Date.now() / 1000) return null;
    return session;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<Session | null> {
  const store = await cookies();
  return verifyToken(store.get(ADMIN_COOKIE)?.value);
}

export async function getCustomerSession(): Promise<Session | null> {
  const store = await cookies();
  return verifyToken(store.get(CUSTOMER_COOKIE)?.value);
}

export async function setAdminSession(id: number, name: string): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE, signSession({ kind: "admin", id, exp: expSeconds(), name }), cookieOptions());
}

export async function setCustomerSession(id: number, name: string, phone?: string): Promise<void> {
  const store = await cookies();
  store.set(CUSTOMER_COOKIE, signSession({ kind: "customer", id, exp: expSeconds(), name, phone }), cookieOptions());
}

export async function clearSession(kind: "admin" | "customer"): Promise<void> {
  const store = await cookies();
  store.delete(kind === "admin" ? ADMIN_COOKIE : CUSTOMER_COOKIE);
}

function expSeconds(): number {
  return Math.floor(Date.now() / 1000) + SESSION_DAYS * 24 * 3600;
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  };
}

export function randomToken(bytes = 16): string {
  return randomBytes(bytes).toString("hex");
}
