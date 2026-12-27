import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { formatDZD } from "@/lib/money";
import { fr } from "@/lib/i18n/fr";
import { DesignArt } from "@/components/ui/design-visual";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { Pencil } from "@/components/ui/icons";
import { addDesignAction, archiveDesignAction, saveProductAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminDesignsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;

  const rows = await all<{
    product_id: number;
    design_id: number;
    slug: string;
    title_fr: string;
    title_ar: string;
    title_en: string;
    category: string;
    svg: string;
    base_price: number;
    compare_at_price: number | null;
    badge: string | null;
    is_featured: number;
    is_active: number;
    popularity: number;
    image_source: string | null;
    license_note: string | null;
    artist: string | null;
    image_count: number;
  }>(
    `SELECT p.id AS product_id, d.id AS design_id, d.slug, d.title_fr, d.title_ar, d.title_en, d.category, d.svg,
       p.base_price, p.compare_at_price, p.badge, p.is_featured, p.is_active, d.popularity,
       d.image_source, d.license_note, d.artist,
       (SELECT COUNT(*) FROM design_images di WHERE di.design_id = d.id AND di.is_active = 1) AS image_count
     FROM products p JOIN designs d ON d.id = p.design_id ORDER BY p.is_active DESC, d.popularity DESC`,
  );

  const input = "h-8 rounded-lg border border-ink/15 bg-white px-2 text-[11px]";

  return (
    <div>
      <AdminHeader title="Designs et produits" subtitle={`${rows.length} produits · ${rows.filter((r) => r.is_active).length} actifs`} />
      <Flash saved={!!saved} error={error === "compare" ? "Le prix barré doit être supérieur au prix de vente." : error ? "Opération impossible." : undefined} />

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title="Catalogue">
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.product_id} className={`rounded-xl border p-2.5 ${r.is_active ? "border-ink/10" : "border-ink/10 opacity-55"}`}>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link href={`/admin/designs/${r.design_id}`} className="shrink-0 overflow-hidden rounded-lg border border-ink/10" aria-label={`Modifier ${r.title_fr}`}>
                    <DesignArt svg={r.svg} alt={r.title_fr} className="w-14" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/designs/${r.design_id}`} className="block truncate text-[12px] font-semibold hover:underline">
                      {r.title_fr} <span className="font-normal text-muted">/ {r.title_ar}</span>
                    </Link>
                    <p className="text-[10px] text-muted">
                      {r.category} · {r.slug} · pop. {r.popularity} ·{" "}
                      <span className={r.image_count === 0 ? "font-semibold text-[#8A6D12]" : ""}>
                        {r.image_count} image{r.image_count > 1 ? "s" : ""}
                      </span>
                    </p>
                    {r.image_source || r.license_note ? (
                      <p className="truncate text-[9.5px] text-muted">
                        Source: {r.image_source ?? "—"}
                        {r.license_note ? ` · Licence: ${r.license_note}` : ""}
                        {r.artist ? ` · ${r.artist}` : ""}
                      </p>
                    ) : null}
                  </div>
                  <Link
                    href={`/admin/designs/${r.design_id}`}
                    className="flex h-8 items-center gap-1 rounded-full border border-ink/15 px-3 text-[11px] font-semibold hover:bg-ink/5"
                  >
                    <Pencil className="h-3 w-3" />
                    Gérer
                  </Link>
                  <form action={saveProductAction} className="flex flex-wrap items-center gap-1">
                    <input type="hidden" name="productId" value={r.product_id} />
                    <input name="basePrice" type="number" min={0} step={50} defaultValue={r.base_price} aria-label="Prix" className={`${input} w-20`} />
                    <input name="compareAt" type="number" min={0} step={50} defaultValue={r.compare_at_price ?? ""} placeholder="barré" aria-label="Prix barré" className={`${input} w-20`} />
                    <input name="badge" defaultValue={r.badge ?? ""} placeholder="badge" aria-label="Badge" className={`${input} w-16`} />
                    <label className="flex items-center gap-0.5 text-[10px]"><input type="checkbox" name="featured" defaultChecked={r.is_featured === 1} className="accent-[#101418]" /> vedette</label>
                    <label className="flex items-center gap-0.5 text-[10px]"><input type="checkbox" name="active" defaultChecked={r.is_active === 1} className="accent-[#101418]" /> actif</label>
                    <button type="submit" className="h-7 rounded-full bg-ink px-2.5 text-[10px] font-semibold text-white">OK</button>
                  </form>
                  {r.is_active ? (
                    <form action={archiveDesignAction}>
                      <input type="hidden" name="productId" value={r.product_id} />
                      <button type="submit" className="text-[10px] font-medium text-danger hover:underline">Archiver</button>
                    </form>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Ajouter un design">
          <form action={addDesignAction} className="space-y-1.5">
            <input name="titleFr" required placeholder="Titre FR" className={`${input} h-9 w-full`} />
            <input name="titleAr" required placeholder="العنوان AR" dir="rtl" className={`${input} h-9 w-full`} />
            <input name="titleEn" required placeholder="Title EN" className={`${input} h-9 w-full`} />
            <select name="category" className={`${input} h-9 w-full`}>
              {Object.entries(fr.categories).filter(([k]) => k !== "custom").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input name="basePrice" type="number" min={0} step={50} defaultValue={2400} placeholder="Prix de base" className={`${input} h-9 w-full`} />
            <label className="block text-[10.5px] text-muted">Fichier SVG (ou collez le code ci-dessous)
              <input name="svgFile" type="file" accept="image/svg+xml" className="mt-1 block w-full text-[10.5px]" />
            </label>
            <textarea name="svgText" rows={4} placeholder="<svg …>" className="w-full rounded-lg border border-ink/15 bg-white p-2 font-mono text-[10px]" />
            <p className="text-[10px] leading-relaxed text-muted">Le design doit être une œuvre originale ou dûment licenciée. Les SVG contenant des scripts ou des liens externes sont refusés.</p>
            <button type="submit" className="h-9 w-full rounded-full bg-lime text-[11.5px] font-bold text-ink">Créer le produit</button>
          </form>
          <p className="mt-2 text-[10px] text-muted">Prix affichés en DZD · couverture et matière ajoutent leurs suppléments au moment de la commande.</p>
          <p className="mt-1 text-[10px] text-muted">Exemple de prix final : {formatDZD(2400, "fr")} + couverture + matière.</p>
        </Card>
      </div>
    </div>
  );
}
