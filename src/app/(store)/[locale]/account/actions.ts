"use server";

import { redirect } from "next/navigation";
import { get, run } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { normalizeAlgerianPhone } from "@/lib/phone";
import { clearSession, setCustomerSession } from "@/lib/auth";

export async function loginAction(locale: string, formData: FormData) {
  const phone = normalizeAlgerianPhone(String(formData.get("phone") ?? ""));
  const password = String(formData.get("password") ?? "");
  if (!phone || !password) redirect(`/${locale}/account?error=credentials&mode=login`);
  const user = await get<{ id: number; name: string; phone: string; password_hash: string }>(
    "SELECT id, name, phone, password_hash FROM accounts WHERE phone = ?",
    phone,
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    redirect(`/${locale}/account?error=credentials&mode=login`);
  }
  await setCustomerSession(user.id, user.name, user.phone);
  redirect(`/${locale}/account`);
}

export async function registerAction(locale: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const phone = normalizeAlgerianPhone(String(formData.get("phone") ?? ""));
  const password = String(formData.get("password") ?? "");
  if (name.length < 2 || !phone || password.length < 8) {
    redirect(`/${locale}/account?error=fields&mode=register`);
  }
  const existing = await get<{ id: number }>("SELECT id FROM accounts WHERE phone = ?", phone);
  if (existing) redirect(`/${locale}/account?error=exists&mode=register`);
  const res = await get<{ id: number }>("INSERT INTO accounts (name, phone, password_hash) VALUES (?, ?, ?) RETURNING id", name, phone, hashPassword(password));
  await setCustomerSession(Number(res?.id ?? 0), name, phone);
  redirect(`/${locale}/account`);
}

export async function logoutAction(locale: string) {
  await clearSession("customer");
  redirect(`/${locale}/account`);
}
