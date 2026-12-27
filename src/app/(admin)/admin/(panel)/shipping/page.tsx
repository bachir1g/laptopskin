import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { AdminHeader, Flash } from "@/components/admin/ui";
import { saveWilayaFeesAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminShippingPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { saved } = await searchParams;

  const wilayas = await all<{
    code: number;
    name_fr: string;
    name_ar: string;
    home_fee: number | null;
    office_fee: number | null;
    eta_min: number;
    eta_max: number;
    is_active: number;
  }>("SELECT code, name_fr, name_ar, home_fee, office_fee, eta_min, eta_max, is_active FROM wilayas ORDER BY code");

  const numInput = "h-7 w-full rounded-md border border-ink/15 bg-white px-1.5 text-[10.5px]";

  return (
    <div>
      <AdminHeader
        title="Livraison"
        subtitle="Tarifs et délais par wilaya · les montants ci-dessous sont des valeurs de démonstration à ajuster"
      />
      <Flash saved={!!saved} />
      <form action={saveWilayaFeesAction}>
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-warning/8 px-3 py-2 text-[11px] text-warning">
          <span>Vérifiez chaque tarif avec vos transporteurs avant mise en ligne. 58 wilayas.</span>
          <button type="submit" className="shrink-0 rounded-full bg-ink px-4 py-1.5 text-[11px] font-semibold text-white">Tout enregistrer</button>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white/70">
          <table className="w-full min-w-[680px] text-[11px]">
            <thead className="sticky top-0 bg-paper-2/95 backdrop-blur">
              <tr className="text-[9.5px] uppercase tracking-wide text-muted">
                <th className="px-3 py-2 text-start font-medium">Wilaya</th>
                <th className="px-2 py-2 text-start font-medium">Domicile (DZD)</th>
                <th className="px-2 py-2 text-start font-medium">Bureau (DZD)</th>
                <th className="px-2 py-2 text-start font-medium">Délai min</th>
                <th className="px-2 py-2 text-start font-medium">Délai max</th>
                <th className="px-2 py-2 text-center font-medium">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {wilayas.map((w) => (
                <tr key={w.code}>
                  <td className="px-3 py-1.5 whitespace-nowrap font-medium">
                    <span className="text-muted">{String(w.code).padStart(2, "0")}</span> {w.name_fr}
                    <span className="ms-1" dir="rtl">{w.name_ar}</span>
                  </td>
                  <td className="px-2 py-1.5"><input name={`home_${w.code}`} type="number" min={0} defaultValue={w.home_fee ?? ""} className={numInput} aria-label={`Domicile ${w.name_fr}`} /></td>
                  <td className="px-2 py-1.5"><input name={`office_${w.code}`} type="number" min={0} defaultValue={w.office_fee ?? ""} className={numInput} aria-label={`Bureau ${w.name_fr}`} /></td>
                  <td className="px-2 py-1.5"><input name={`eta_min_${w.code}`} type="number" min={0} defaultValue={w.eta_min} className={numInput} aria-label={`Délai min ${w.name_fr}`} /></td>
                  <td className="px-2 py-1.5"><input name={`eta_max_${w.code}`} type="number" min={1} defaultValue={w.eta_max} className={numInput} aria-label={`Délai max ${w.name_fr}`} /></td>
                  <td className="px-2 py-1.5 text-center"><input type="checkbox" name={`active_${w.code}`} defaultChecked={w.is_active === 1} aria-label={`Active ${w.name_fr}`} className="size-3.5 accent-[#101418]" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex justify-end">
          <button type="submit" className="h-10 rounded-full bg-ink px-6 text-[12px] font-semibold text-white">Enregistrer les 58 wilayas</button>
        </div>
      </form>
    </div>
  );
}
