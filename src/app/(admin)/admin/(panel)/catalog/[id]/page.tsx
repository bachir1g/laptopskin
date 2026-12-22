import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { all, get } from "@/lib/db";
import { COVERAGE_LABELS } from "@/lib/print";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { ChevronLeft } from "@/components/ui/icons";
import { saveTemplateAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

const COVERAGES = ["top_lid", "palm_rest", "trackpad", "keyboard_deck", "bottom_cover", "full"];
const STATUSES = ["verified", "provisional", "pending", "rejected"];

export default async function AdminTemplatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { saved, error } = await searchParams;
  const modelId = Number(id);
  if (!Number.isInteger(modelId)) notFound();

  const model = get<{ id: number; name: string; brand: string; series_name: string | null; status: string; product_number: string | null }>(
    `SELECT m.id, m.name, b.name AS brand, s.name AS series_name, m.verification_status AS status, m.product_number
     FROM laptop_models m JOIN brands b ON b.id = m.brand_id LEFT JOIN laptop_series s ON s.id = m.series_id WHERE m.id = ?`,
    modelId,
  );
  if (!model) notFound();

  const template = get<{
    id: number;
    name: string;
    version: string;
    lid_width_mm: number | null;
    lid_height_mm: number | null;
    deck_width_mm: number | null;
    deck_height_mm: number | null;
    trackpad_width_mm: number | null;
    trackpad_height_mm: number | null;
    corner_radius_mm: number | null;
    verification_status: string;
    verification_source: string | null;
  }>("SELECT * FROM device_templates WHERE model_id = ? ORDER BY id DESC LIMIT 1", modelId);

  const coverageRows = template
    ? all<{ coverage: string; is_available: number; artwork_width_mm: number | null; artwork_height_mm: number | null }>(
        "SELECT coverage, is_available, artwork_width_mm, artwork_height_mm FROM template_coverages WHERE template_id = ?",
        template.id,
      )
    : [];

  const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-[12px]";

  return (
    <div>
      <AdminHeader
        title={`${model.brand} · ${model.name}`}
        subtitle={`${model.series_name ?? "Sans série"} ${model.product_number ? `· ${model.product_number}` : ""} · statut ${model.status}`}
        actions={<Link href="/admin/catalog" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted hover:text-ink"><ChevronLeft size={13} /> Catalogue</Link>}
      />
      <Flash saved={!!saved} error={error ? "Enregistrement impossible." : undefined} />

      <form action={saveTemplateAction} className="grid gap-4 xl:grid-cols-2">
        <input type="hidden" name="modelId" value={modelId} />
        {template ? <input type="hidden" name="templateId" value={template.id} /> : null}

        <Card title="Gabarit du modèle">
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-medium">Nom du gabarit<input name="templateName" defaultValue={template?.name ?? ""} className={input} /></label>
              <label className="text-[11px] font-medium">Version<input name="version" defaultValue={template?.version ?? "1"} className={input} /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-medium">
                Statut de vérification
                <select name="status" defaultValue={template?.verification_status ?? "pending"} className={input}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="text-[11px] font-medium">Rayon des coins (mm)<input name="cornerRadiusMm" type="number" step="0.1" defaultValue={template?.corner_radius_mm ?? ""} className={input} /></label>
            </div>
            <label className="block text-[11px] font-medium">
              Source de vérification (document, mesure…)
              <textarea name="source" rows={2} defaultValue={template?.verification_source ?? ""} className="w-full rounded-lg border border-ink/15 bg-white p-2 text-[12px]" />
            </label>

            <p className="border-t border-ink/10 pt-2 text-[11px] font-semibold">Dimensions mesurées (mm)</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-medium">Capot L<input name="lidWidthMm" type="number" step="0.1" defaultValue={template?.lid_width_mm ?? ""} className={input} /></label>
              <label className="text-[11px] font-medium">Capot H<input name="lidHeightMm" type="number" step="0.1" defaultValue={template?.lid_height_mm ?? ""} className={input} /></label>
              <label className="text-[11px] font-medium">Base L<input name="deckWidthMm" type="number" step="0.1" defaultValue={template?.deck_width_mm ?? ""} className={input} /></label>
              <label className="text-[11px] font-medium">Base H<input name="deckHeightMm" type="number" step="0.1" defaultValue={template?.deck_height_mm ?? ""} className={input} /></label>
              <label className="text-[11px] font-medium">Touchpad L<input name="trackpadWidthMm" type="number" step="0.1" defaultValue={template?.trackpad_width_mm ?? ""} className={input} /></label>
              <label className="text-[11px] font-medium">Touchpad H<input name="trackpadHeightMm" type="number" step="0.1" defaultValue={template?.trackpad_height_mm ?? ""} className={input} /></label>
            </div>
            <button type="submit" className="h-10 w-full rounded-full bg-lime text-[12.5px] font-bold text-ink">Enregistrer le gabarit</button>
          </div>
        </Card>

        <Card title="Couvertures disponibles">
          <p className="mb-2 rounded-lg bg-warning/8 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-warning">
            N&apos;activez une couverture que si ses dimensions sont réellement mesurées. Les champs vides restent indisponibles.
          </p>
          <div className="space-y-1.5">
            {COVERAGES.map((cov) => {
              const row = coverageRows.find((c) => c.coverage === cov);
              return (
                <div key={cov} className="grid grid-cols-[1fr_70px_70px_24px] items-center gap-1.5 rounded-lg bg-paper-2/50 px-2 py-1.5 text-[11px]">
                  <span className="font-medium">{COVERAGE_LABELS[cov]?.fr ?? cov}</span>
                  <input name={`cov_${cov}_w`} type="number" step="0.1" placeholder="L mm" defaultValue={row?.artwork_width_mm ?? ""} className="h-7 rounded border border-ink/15 px-1.5 text-[10.5px]" />
                  <input name={`cov_${cov}_h`} type="number" step="0.1" placeholder="H mm" defaultValue={row?.artwork_height_mm ?? ""} className="h-7 rounded border border-ink/15 px-1.5 text-[10.5px]" />
                  <input type="checkbox" name={`cov_${cov}_on`} defaultChecked={row?.is_available === 1} aria-label={`Activer ${cov}`} className="size-4 accent-[#101418]" />
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted">
            Le chemin de découpe est généré automatiquement à partir des dimensions du capot. Fond perdu 2 mm, marge de sécurité 3 mm, tolérance 0.5 mm par défaut.
          </p>
        </Card>
      </form>
    </div>
  );
}
