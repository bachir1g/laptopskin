import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAdminSession } from "@/lib/auth";
import { Logo } from "@/components/store/logo";
import { adminLoginAction } from "../actions";

export const metadata: Metadata = { title: "Lamsa Admin" };
export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await getAdminSession();
  if (session?.kind === "admin") redirect("/admin");
  const { error } = await searchParams;

  return (
    <div className="flex min-h-dvh items-center justify-center bg-ink px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo locale="fr" dark />
        </div>
        <form action={adminLoginAction} className="rounded-3xl bg-paper p-6 shadow-2xl">
          <h1 className="text-lg font-semibold">Connexion administrateur</h1>
          <p className="mt-0.5 text-[11.5px] text-muted">Accès réservé à l&apos;équipe Lamsa.</p>
          <div className="mt-4 space-y-3">
            <label className="block text-[12px] font-medium">
              Identifiant
              <input name="username" required autoComplete="username" className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm" />
            </label>
            <label className="block text-[12px] font-medium">
              Mot de passe
              <input name="password" type="password" required autoComplete="current-password" className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm" />
            </label>
          </div>
          {error ? <p className="mt-2 text-[11.5px] font-medium text-danger">Identifiant ou mot de passe incorrect.</p> : null}
          <button type="submit" className="mt-4 h-11 w-full rounded-full bg-lime text-sm font-bold text-ink">
            Se connecter
          </button>
        </form>
        <p className="mt-4 text-center text-[10.5px] text-white/35">Lamsa Admin · Session sécurisée</p>
      </div>
    </div>
  );
}
