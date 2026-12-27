import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { get } from "@/lib/db";
import { Logo } from "@/components/store/logo";
import { AdminNav } from "@/components/admin/admin-nav";
import { ExternalLink, Logout } from "@/components/ui/icons";
import { adminLogoutAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session || session.kind !== "admin") redirect("/admin/login");
  const user = await await get<{ username: string; role: string }>("SELECT username, role FROM admin_users WHERE id = ?", session.id);
  if (!user) redirect("/admin/login");

  return (
    <div className="min-h-dvh bg-[#F3F1EA] text-ink">
      <div className="lg:grid lg:grid-cols-[236px_1fr]">
        <aside className="hidden border-e border-ink/10 bg-ink text-white lg:sticky lg:top-0 lg:block lg:h-dvh">
          <div className="flex h-full flex-col">
            <div className="px-5 py-5">
              <Logo locale="fr" dark />
            </div>
            <AdminNav role={user.role} />
            <div className="mt-auto border-t border-white/10 px-5 py-4 text-[11px] text-white/40">
              <p className="font-medium text-white/60">
                {user.username} · {user.role}
              </p>
              <form action={adminLogoutAction}>
                <button type="submit" className="mt-2 flex items-center gap-1.5 text-white/60 hover:text-lime">
                  <Logout size={13} /> Déconnexion
                </button>
              </form>
              <a href="/fr" className="mt-2 flex items-center gap-1.5 text-white/60 hover:text-lime">
                <ExternalLink size={13} /> Voir la boutique
              </a>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="sticky top-0 z-30 border-b border-ink/10 bg-[#F3F1EA]/90 px-4 py-2 backdrop-blur lg:hidden">
            <div className="flex items-center justify-between">
              <Logo locale="fr" />
              <form action={adminLogoutAction}>
                <button type="submit" className="text-[11px] font-medium">
                  Déconnexion
                </button>
              </form>
            </div>
            <AdminNav role={user.role} mobile />
          </div>
          <main className="p-4 md:p-7">{children}</main>
        </div>
      </div>
    </div>
  );
}
