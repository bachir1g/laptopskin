import { redirect } from "next/navigation";
import { get, run } from "./db";
import { getAdminSession } from "./auth";

export type AdminUser = { id: number; username: string; role: string };

export const ADMIN_ROLES = ["owner", "admin", "operator"] as const;

export async function requireAdmin(roles: string[] = [...ADMIN_ROLES]): Promise<AdminUser> {
  const session = await getAdminSession();
  if (!session || session.kind !== "admin") redirect("/admin/login");
  const user = await get<AdminUser>("SELECT id, username, role FROM admin_users WHERE id = ?", session.id);
  if (!user) redirect("/admin/login");
  if (!roles.includes(user.role)) redirect("/admin?error=forbidden");
  return user;
}

export async function audit(
  user: AdminUser,
  action: string,
  entity?: string,
  entityId?: string | number,
  details?: string,
): Promise<void> {
  await run(
    "INSERT INTO admin_audit (admin_id, admin_name, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?, ?)",
    user.id,
    user.username,
    action,
    entity ?? null,
    entityId != null ? String(entityId) : null,
    details ?? null,
  );
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}
