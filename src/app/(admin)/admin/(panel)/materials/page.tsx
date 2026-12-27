import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { addMaterialAction, saveMaterialAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminMaterialsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;

  const materials = await all<{ id: number; slug: string; name_fr: string; name_ar: string; name_en: string; finish: string; price_delta: number; is_active: number }>(
    "SELECT * FROM materials ORDER BY sort",
  );

  const input = "h-8 rounded-lg border border-ink/15 bg-white px-2 text-[11px]";

  return (
    <div>
      <AdminHeader title="Matières et finitions" subtitle="Suppléments appliqués au prix de base" />
      <Flash saved={!!saved} error={error ? "Opération impossible." : undefined} />
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card title={`Matières (${materials.length})`}>
          <ul className="space-y-2">
            {materials.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/10 p-2.5 text-[11.5px]">
                <div>
                  <p className="font-semibold">{m.name_fr} <span className="font-normal text-muted">/ {m.name_ar} / {m.name_en}</span></p>
                  <p className="text-[10px] text-muted">{m.slug} · {m.finish}</p>
                </div>
                <form action={saveMaterialAction} className="flex items-center gap-1.5">
                  <input type="hidden" name="id" value={m.id} />
                  <input name="priceDelta" type="number" step={50} defaultValue={m.price_delta} aria-label="Supplément" className={`${input} w-24`} />
                  <label className="flex items-center gap-0.5 text-[10px]"><input type="checkbox" name="active" defaultChecked={m.is_active === 1} className="accent-[#101418]" /> actif</label>
                  <button type="submit" className="h-7 rounded-full bg-ink px-2.5 text-[10px] font-semibold text-white">OK</button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Ajouter une matière">
          <form action={addMaterialAction} className="space-y-1.5">
            <input name="nameFr" required placeholder="Nom FR" className={`${input} h-9 w-full`} />
            <input name="nameAr" placeholder="الاسم AR" dir="rtl" className={`${input} h-9 w-full`} />
            <input name="nameEn" placeholder="Name EN" className={`${input} h-9 w-full`} />
            <select name="finish" className={`${input} h-9 w-full`}>
              <option value="matte">matte</option>
              <option value="glossy">glossy</option>
              <option value="carbon">carbon</option>
              <option value="textured">textured</option>
              <option value="embossed">embossed</option>
              <option value="holographic">holographic</option>
              <option value="transparent">transparent</option>
            </select>
            <input name="priceDelta" type="number" step={50} defaultValue={0} placeholder="Supplément DZD" className={`${input} h-9 w-full`} />
            <button type="submit" className="h-9 w-full rounded-full bg-lime text-[11.5px] font-bold text-ink">Ajouter</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
