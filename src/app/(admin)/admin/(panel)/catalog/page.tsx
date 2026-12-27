import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { ArrowRight, Plus } from "@/components/ui/icons";
import { addBrandAction, addModelAction, addSeriesAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;

  const brands = await all<{ id: number; slug: string; name: string; accent: string | null; models: number }>(
    `SELECT b.id, b.slug, b.name, b.accent, COUNT(m.id) AS models FROM brands b LEFT JOIN laptop_models m ON m.brand_id = b.id GROUP BY b.id ORDER BY b.sort`,
  );
  const series = await all<{ id: number; brand_id: number; name: string }>("SELECT id, brand_id, name FROM laptop_series ORDER BY sort");
  const models = await all<{
    id: number;
    name: string;
    slug: string;
    brand: string;
    series_name: string | null;
    status: string;
    product_number: string | null;
    template_id: number | null;
    lid_w: number | null;
    lid_h: number | null;
    tpl_status: string | null;
    coverages: number;
  }>(
    `SELECT m.id, m.name, m.slug, b.name AS brand, s.name AS series_name, m.verification_status AS status, m.product_number,
       t.id AS template_id, t.lid_width_mm AS lid_w, t.lid_height_mm AS lid_h, t.verification_status AS tpl_status,
       (SELECT COUNT(*) FROM template_coverages tc WHERE tc.template_id = t.id AND tc.is_available = 1) AS coverages
     FROM laptop_models m JOIN brands b ON b.id = m.brand_id LEFT JOIN laptop_series s ON s.id = m.series_id
     LEFT JOIN device_templates t ON t.model_id = m.id
     ORDER BY b.sort, m.name`,
  );

  const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-[12px]";

  return (
    <div>
      <AdminHeader title="Catalogue" subtitle="Marques, séries, modèles et gabarits de découpe" />
      <Flash saved={!!saved} error={error ? "Opération impossible (doublon ou champ manquant)." : undefined} />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Marques" className="xl:col-span-1">
          <ul className="space-y-1.5">
            {brands.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11.5px]">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full" style={{ backgroundColor: b.accent ?? "#101418" }} />
                  <b>{b.name}</b>
                  <span className="text-muted">{b.models} modèles</span>
                </span>
                <span className="text-[10px] text-muted">{series.filter((s) => s.brand_id === b.id).length} séries</span>
              </li>
            ))}
          </ul>
          <form action={addBrandAction} className="mt-3 space-y-1.5 border-t border-ink/10 pt-3">
            <p className="text-[11px] font-semibold">Ajouter une marque</p>
            <input name="name" required placeholder="Nom" className={input} />
            <input name="nameAr" placeholder="Nom arabe" className={input} />
            <input name="accent" type="color" defaultValue="#101418" className="h-9 w-full rounded-lg border border-ink/15" />
            <button type="submit" className="flex h-9 w-full items-center justify-center gap-1 rounded-full bg-ink text-[11.5px] font-semibold text-white"><Plus size={13} /> Ajouter</button>
          </form>
        </Card>

        <Card title="Séries">
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {brands.map((b) => {
              const list = series.filter((s) => s.brand_id === b.id);
              if (list.length === 0) return null;
              return (
                <p key={b.id} className="text-[11px]">
                  <b>{b.name}:</b> <span className="text-muted">{list.map((s) => s.name).join(" · ")}</span>
                </p>
              );
            })}
          </div>
          <form action={addSeriesAction} className="mt-3 space-y-1.5 border-t border-ink/10 pt-3">
            <p className="text-[11px] font-semibold">Ajouter une série</p>
            <select name="brandId" required className={input}>
              <option value="">Marque…</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input name="name" required placeholder="Nom de la série" className={input} />
            <button type="submit" className="flex h-9 w-full items-center justify-center gap-1 rounded-full border border-ink/20 text-[11.5px] font-semibold"><Plus size={13} /> Ajouter</button>
          </form>
        </Card>

        <Card title="Ajouter un modèle">
          <form action={addModelAction} className="space-y-1.5">
            <select name="brandId" required className={input}>
              <option value="">Marque…</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select name="seriesId" className={input}>
              <option value="">Série (optionnel)…</option>
              {series.map((s) => <option key={s.id} value={s.id}>{brands.find((b) => b.id === s.brand_id)?.name} · {s.name}</option>)}
            </select>
            <input name="name" required placeholder="Nom exact (ex. Pavilion 15-eg)" className={input} />
            <input name="productNumber" placeholder="Numéro produit" className={input} />
            <input name="modelIdentifier" placeholder="Identifiant modèle" className={input} />
            <input name="screenSize" placeholder="Écran (15.6&quot;)" className={input} />
            <input name="notes" placeholder="Notes internes" className={input} />
            <button type="submit" className="flex h-9 w-full items-center justify-center gap-1 rounded-full bg-lime text-[11.5px] font-bold text-ink"><Plus size={13} /> Créer</button>
          </form>
        </Card>
      </div>

      <Card title={`Modèles (${models.length})`} className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[11.5px]">
            <thead>
              <tr className="border-b border-ink/8 text-[10px] uppercase tracking-wide text-muted">
                <th className="px-2 py-2 text-start font-medium">Modèle</th>
                <th className="px-2 py-2 text-start font-medium">Marque / série</th>
                <th className="px-2 py-2 text-start font-medium">N° produit</th>
                <th className="px-2 py-2 text-start font-medium">Gabarit</th>
                <th className="px-2 py-2 text-start font-medium">Statut</th>
                <th className="px-2 py-2 text-end font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {models.map((m) => (
                <tr key={m.id} className="hover:bg-paper-2/50">
                  <td className="px-2 py-2 font-medium">{m.name}</td>
                  <td className="px-2 py-2 text-muted">{m.brand}{m.series_name ? ` · ${m.series_name}` : ""}</td>
                  <td className="px-2 py-2 text-muted">{m.product_number ?? "—"}</td>
                  <td className="px-2 py-2">
                    {m.template_id ? (
                      <span className="text-muted">
                        {m.lid_w && m.lid_h ? `${m.lid_w} × ${m.lid_h} mm` : "dimensions ?"} · {m.coverages} cov. · {m.tpl_status}
                      </span>
                    ) : (
                      <span className="text-danger">Aucun</span>
                    )}
                  </td>
                  <td className="px-2 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${m.status === "verified" ? "bg-success/10 text-success" : m.status === "provisional" ? "bg-warning/10 text-warning" : "bg-ink/8 text-muted"}`}>{m.status}</span>
                  </td>
                  <td className="px-2 py-2 text-end">
                    <Link href={`/admin/catalog/${m.id}`} className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline">
                      Gabarit <ArrowRight size={11} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
