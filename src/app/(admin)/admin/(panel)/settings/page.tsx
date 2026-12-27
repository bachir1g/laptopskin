import { requireAdmin } from "@/lib/admin";
import { all, getSettings } from "@/lib/db";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import {
  addAnnouncementAction,
  addPromoAction,
  changeAdminPasswordAction,
  deleteAnnouncementAction,
  saveSettingsAction,
  toggleAnnouncementAction,
  togglePromoAction,
} from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const user = await requireAdmin(["owner", "admin"]);
  const { saved, error } = await searchParams;
  const s = await getSettings();
  const announcements = await all<{ id: number; message_fr: string; message_ar: string; message_en: string | null; is_active: number }>(
    "SELECT * FROM announcements ORDER BY sort",
  );
  const promos = await all<{ code: string; percent: number; is_active: number }>(
    "SELECT code, percent, is_active FROM promo_codes ORDER BY code",
  );

  const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-[12px]";
  const label = "block text-[11px] font-medium";

  return (
    <div>
      <AdminHeader title="Paramètres" subtitle={`Rôle : ${user.role} · ces valeurs alimentent la boutique publique`} />
      <Flash saved={!!saved} error={error === "password" ? "Mot de passe actuel incorrect ou nouveau trop court (8 caractères min)." : error ? "Opération impossible." : undefined} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Contact et réseaux sociaux">
          <form action={saveSettingsAction} className="space-y-2">
            <label className={label}>Téléphone support<input name="support_phone" defaultValue={s.support_phone ?? ""} className={input} dir="ltr" /></label>
            <label className={label}>E-mail support<input name="support_email" defaultValue={s.support_email ?? ""} className={input} dir="ltr" /></label>
            <label className={label}>Numéro WhatsApp (format international, vide = non affiché)<input name="whatsapp_number" defaultValue={s.whatsapp_number ?? ""} className={input} dir="ltr" placeholder="+213..." /></label>
            <label className={label}>Instagram URL<input name="instagram_url" defaultValue={s.instagram_url ?? ""} className={input} dir="ltr" /></label>
            <label className={label}>Facebook URL<input name="facebook_url" defaultValue={s.facebook_url ?? ""} className={input} dir="ltr" /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className={label}>Ville<input name="company_city" defaultValue={s.company_city ?? ""} className={input} /></label>
              <label className={label}>Pays<input name="company_country" defaultValue={s.company_country ?? ""} className={input} /></label>
            </div>
            <button type="submit" className="h-9 w-full rounded-full bg-ink text-[12px] font-semibold text-white">Enregistrer</button>
          </form>
        </Card>

        <Card title="Paiements">
          <form action={saveSettingsAction} className="space-y-2">
            <label className={label}>
              Paiement à la livraison
              <select name="cod_enabled" defaultValue={s.cod_enabled ?? "1"} className={input}>
                <option value="1">Activé</option>
                <option value="0">Désactivé</option>
              </select>
            </label>
            <label className={label}>
              Instructions BaridiMob (affichées au client, vide = méthode indisponible)
              <textarea name="payment_baridimob" rows={2} defaultValue={s.payment_baridimob ?? ""} className="w-full rounded-lg border border-ink/15 bg-white p-2 text-[12px]" />
            </label>
            <label className={label}>
              Instructions CCP (vide = méthode indisponible)
              <textarea name="payment_ccp" rows={2} defaultValue={s.payment_ccp ?? ""} className="w-full rounded-lg border border-ink/15 bg-white p-2 text-[12px]" />
            </label>
            <label className={label}>Seuil de livraison gratuite (DZD, 0 = désactivé)<input name="free_shipping_threshold" type="number" min={0} defaultValue={s.free_shipping_threshold ?? "0"} className={input} /></label>
            <p className="text-[10px] leading-relaxed text-muted">
              CIB et Edahabia restent désactivés tant qu&apos;aucune passerelle de paiement autorisée n&apos;est intégrée. Aucune donnée de carte n&apos;est stockée.
            </p>
            <button type="submit" className="h-9 w-full rounded-full bg-ink text-[12px] font-semibold text-white">Enregistrer</button>
          </form>
        </Card>

        <Card title="Production et service">
          <form action={saveSettingsAction} className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <label className={label}>Production min (jours)<input name="production_days_min" type="number" min={0} defaultValue={s.production_days_min ?? "3"} className={input} /></label>
              <label className={label}>Production max (jours)<input name="production_days_max" type="number" min={1} defaultValue={s.production_days_max ?? "5"} className={input} /></label>
            </div>
            <label className={label}>Délai de retour (jours)<input name="returns_days" type="number" min={0} defaultValue={s.returns_days ?? "7"} className={input} /></label>
            <button type="submit" className="h-9 w-full rounded-full bg-ink text-[12px] font-semibold text-white">Enregistrer</button>
          </form>
        </Card>

        <Card title="Mot de passe administrateur">
          <form action={changeAdminPasswordAction} className="space-y-2">
            <label className={label}>Mot de passe actuel<input name="current" type="password" required className={input} autoComplete="current-password" /></label>
            <label className={label}>Nouveau mot de passe (8 caractères min.)<input name="next" type="password" required minLength={8} className={input} autoComplete="new-password" /></label>
            <button type="submit" className="h-9 w-full rounded-full border border-ink/20 text-[12px] font-semibold">Changer le mot de passe</button>
          </form>
        </Card>

        <Card title="Annonces (bandeau d'accueil)" className="xl:col-span-2">
          <ul className="space-y-1.5">
            {announcements.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11px]">
                <span className="min-w-0">
                  <span className="font-medium">{a.message_fr}</span>
                  <span className="block text-muted" dir="rtl">{a.message_ar}</span>
                  {a.message_en ? <span className="block text-muted">{a.message_en}</span> : null}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${a.is_active ? "bg-success/10 text-success" : "bg-ink/8 text-muted"}`}>
                    {a.is_active ? "active" : "inactive"}
                  </span>
                  <form action={toggleAnnouncementAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="rounded-full border border-ink/20 px-2 py-0.5 text-[9.5px] font-medium">Basculer</button>
                  </form>
                  <form action={deleteAnnouncementAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="rounded-full border border-danger/40 px-2 py-0.5 text-[9.5px] font-medium text-danger">Supprimer</button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
          <form action={addAnnouncementAction} className="mt-3 grid gap-1.5 border-t border-ink/10 pt-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <input name="messageFr" required placeholder="Message FR" className={input} />
            <input name="messageAr" required placeholder="الرسالة AR" dir="rtl" className={input} />
            <input name="messageEn" placeholder="Message EN" className={input} />
            <button type="submit" className="h-9 rounded-full bg-lime px-4 text-[11.5px] font-bold text-ink">Ajouter</button>
          </form>
        </Card>

        <Card title="Codes promo" className="xl:col-span-2">
          {promos.length === 0 ? (
            <p className="text-[11.5px] text-muted">Aucun code promo.</p>
          ) : (
            <ul className="space-y-1.5">
              {promos.map((p) => (
                <li key={p.code} className="flex items-center justify-between rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11px]">
                  <span className="font-mono font-semibold" dir="ltr">
                    {p.code} <span className="font-sans font-normal text-muted">-{p.percent}%</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${p.is_active ? "bg-success/10 text-success" : "bg-ink/8 text-muted"}`}>
                      {p.is_active ? "actif" : "inactif"}
                    </span>
                    <form action={togglePromoAction}>
                      <input type="hidden" name="code" value={p.code} />
                      <button type="submit" className="rounded-full border border-ink/20 px-2 py-0.5 text-[9.5px] font-medium">Basculer</button>
                    </form>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <form action={addPromoAction} className="mt-3 flex gap-1.5 border-t border-ink/10 pt-3">
            <input name="code" required maxLength={30} placeholder="CODE" className={`${input} uppercase`} />
            <input name="percent" type="number" min={1} max={90} required placeholder="%" className={`${input} w-24`} />
            <button type="submit" className="h-9 shrink-0 rounded-full bg-ink px-4 text-[11.5px] font-semibold text-white">Ajouter</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
