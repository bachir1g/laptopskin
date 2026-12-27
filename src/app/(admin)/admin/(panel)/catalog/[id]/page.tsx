import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { all, get } from "@/lib/db";
import { COVERAGE_LABELS } from "@/lib/print";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { ChevronLeft } from "@/components/ui/icons";
import { saveTemplateAction } from "@/app/(admin)/admin/actions";
import {
  MODEL_IMAGE_ANGLES,
  MODEL_IMAGE_KINDS,
  getModelImages,
  type ModelImageRow,
} from "@/lib/model-images";
import {
  deleteModelImageAction,
  moveModelImageAction,
  setPrimaryModelImageAction,
  updateModelImageAction,
  uploadModelImagesAction,
} from "@/app/(admin)/admin/model-image-actions";
import { mediaUrl } from "@/lib/media-storage";

export const dynamic = "force-dynamic";

const COVERAGES = ["top_lid", "palm_rest", "trackpad", "keyboard_deck", "bottom_cover", "full"];
const STATUSES = ["verified", "provisional", "pending", "rejected"];

const MODEL_ERROR_MESSAGES: Record<string, string> = {
  files: "Aucun fichier reconnu. Ajoutez au moins une photo.",
  too_many_files: "12 photos maximum par envoi.",
  file_too_large: "Fichier trop volumineux (20 Mo max par image).",
  type: "Format non supporté (JPG, PNG ou WebP).",
  too_small: "Image trop petite (700×500 min).",
  encode_failed: "Traitement impossible, réessayez.",
  notfound: "Modèle introuvable.",
};

export default async function AdminTemplatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string; saved_image?: string; deleted_image?: string; partial?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { saved, error, partial } = await searchParams;
  const modelId = Number(id);
  if (!Number.isInteger(modelId)) notFound();

  const model = await get<{ id: number; slug: string; name: string; brand: string; series_name: string | null; status: string; product_number: string | null }>(
    `SELECT m.id, m.slug, m.name, b.name AS brand, s.name AS series_name, m.verification_status AS status, m.product_number
     FROM laptop_models m JOIN brands b ON b.id = m.brand_id LEFT JOIN laptop_series s ON s.id = m.series_id WHERE m.id = ?`,
    modelId,
  );
  if (!model) notFound();

  const template = await get<{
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
    ? await all<{ coverage: string; is_available: number; artwork_width_mm: number | null; artwork_height_mm: number | null }>(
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
      <Flash
        saved={!!saved}
        error={
          error
            ? (MODEL_ERROR_MESSAGES[error] ?? "Enregistrement impossible.")
            : undefined
        }
        notice={
          saved && partial
            ? `${saved} photo(s) ajoutée(s), ${MODEL_ERROR_MESSAGES[partial] ?? "certains fichiers ignorés"}.`
            : undefined
        }
      />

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

      <div className="mt-4">
        <ModelGalleryCard modelId={modelId} modelSlug={model.slug} />
      </div>
    </div>
  );
}

const MODEL_KIND_LABELS: Record<string, string> = {
  photo: "Photo",
  detail: "Détail",
  lifestyle: "Mise en scène",
};

const MODEL_ANGLE_LABELS: Record<string, string> = {
  flat: "À plat",
  lid_back: "Dos du capot",
  three_quarter: "3/4",
  front: "Face",
  top: "Dessus",
  inner_deck: "Côté intérieur",
  side: "Profil",
  closeup: "Gros plan",
};

async function ModelGalleryCard({ modelId, modelSlug }: { modelId: number; modelSlug: string }) {
  const images = await getModelImages(modelId);
  const input = "h-8 rounded-lg border border-ink/15 bg-white px-2 text-[11px]";

  return (
    <Card
      title={`Photos du modèle · ${images.length} image${images.length > 1 ? "s" : ""}`}
      actions={<span className="text-[11px] text-muted">JPG · PNG · WebP</span>}
    >
      <form action={uploadModelImagesAction} className="space-y-2.5 rounded-xl border border-dashed border-ink/20 bg-ink/[0.02] p-3">
        <input type="hidden" name="modelId" value={modelId} />
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="block text-[10.5px] font-medium text-muted">
            Type
            <select name="kind" defaultValue="photo" className={`${input} mt-1 w-full`}>
              {MODEL_IMAGE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {MODEL_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[10.5px] font-medium text-muted">
            Angle
            <select name="angle" defaultValue="three_quarter" className={`${input} mt-1 w-full`}>
              {MODEL_IMAGE_ANGLES.map((a) => (
                <option key={a} value={a}>
                  {MODEL_ANGLE_LABELS[a]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[10.5px] font-medium text-muted">
            Légende (optionnel)
            <input name="alt" maxLength={160} placeholder="Vue 3/4 du laptop" className={`${input} mt-1 w-full`} />
          </label>
        </div>
        <label className="block text-[11px] text-muted">
          Photos (jusqu&apos;à 12 par envoi)
          <input
            name="files"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            required
            className="mt-1 block w-full text-[11px] file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-white"
          />
        </label>
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-1.5 text-[11px] text-muted">
            <input type="checkbox" name="primary" className="accent-[#101418]" />
            Première photo mise en avant
          </label>
          <button type="submit" className="h-9 rounded-full bg-lime px-5 text-[12px] font-bold text-ink">
            Ajouter des photos
          </button>
        </div>
        <p className="text-[10px] leading-relaxed text-muted">
          Ces photos illustrent l&apos;appareil chez le client (fiche produit et recherche). Elles ne changent rien aux
          gabarits : les dimensions restent à mesurer séparément.
        </p>
      </form>

      {images.length === 0 ? (
        <div className="mt-4 rounded-xl border border-ink/10 bg-ink/[0.02] px-4 py-8 text-center">
          <p className="text-[12.5px] font-medium">Aucune photo pour l&apos;instant</p>
          <p className="mt-1 text-[11px] text-muted">La boutique affiche le laptop en texte tant que la galerie est vide.</p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {images.map((img, index) => (
            <ModelGalleryItem
              key={img.id}
              image={img}
              modelId={modelId}
              index={index}
              total={images.length}
              input={input}
              modelSlug={modelSlug}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

function ModelGalleryItem({
  image,
  modelId,
  index,
  total,
  input,
  modelSlug,
}: {
  image: ModelImageRow;
  modelId: number;
  index: number;
  total: number;
  input: string;
  modelSlug: string;
}) {
  const thumb = mediaUrl(image.thumb_path) || mediaUrl(image.path);
  const full = mediaUrl(image.path);
  void modelSlug;

  return (
    <li className="overflow-hidden rounded-xl border border-ink/10 bg-white">
      <div className="relative aspect-[4/3] bg-ink/5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={full}
          alt={image.alt ?? `${MODEL_KIND_LABELS[image.kind]} ${MODEL_ANGLE_LABELS[image.angle]}`}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute left-1.5 top-1.5 flex gap-1">
          {image.is_primary === 1 ? (
            <span className="rounded-full bg-lime px-2 py-0.5 text-[9.5px] font-bold text-ink">AVANT</span>
          ) : null}
          <span className="rounded-full bg-ink/85 px-2 py-0.5 text-[9.5px] font-medium text-white">
            {MODEL_KIND_LABELS[image.kind]} · {MODEL_ANGLE_LABELS[image.angle]}
          </span>
        </div>
        <span className="absolute bottom-1.5 right-1.5 rounded-full bg-ink/70 px-1.5 py-0.5 text-[9px] font-medium text-white">
          {image.width}×{image.height}
        </span>
      </div>

      <div className="space-y-2 p-2.5">
        <form action={updateModelImageAction} className="space-y-1.5">
          <input type="hidden" name="imageId" value={image.id} />
          <input type="hidden" name="modelId" value={modelId} />
          <div className="grid grid-cols-2 gap-1.5">
            <select name="kind" defaultValue={image.kind} aria-label="Type" className={`${input} h-7 w-full text-[10.5px]`}>
              {MODEL_IMAGE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {MODEL_KIND_LABELS[k]}
                </option>
              ))}
            </select>
            <select name="angle" defaultValue={image.angle} aria-label="Angle" className={`${input} h-7 w-full text-[10.5px]`}>
              {MODEL_IMAGE_ANGLES.map((a) => (
                <option key={a} value={a}>
                  {MODEL_ANGLE_LABELS[a]}
                </option>
              ))}
            </select>
          </div>
          <input name="alt" defaultValue={image.alt ?? ""} maxLength={160} placeholder="Légende" aria-label="Légende" className={`${input} h-7 w-full text-[10.5px]`} />
          <button type="submit" className="h-7 w-full rounded-full bg-ink/8 text-[10.5px] font-semibold">
            Mettre à jour
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1">
          {image.is_primary !== 1 ? (
            <form action={setPrimaryModelImageAction}>
              <input type="hidden" name="imageId" value={image.id} />
              <input type="hidden" name="modelId" value={modelId} />
              <button type="submit" className="rounded-full border border-ink/15 px-2 py-1 text-[10px] font-medium hover:bg-ink/5">
                Avant
              </button>
            </form>
          ) : null}
          <form action={moveModelImageAction}>
            <input type="hidden" name="imageId" value={image.id} />
            <input type="hidden" name="modelId" value={modelId} />
            <input type="hidden" name="direction" value="up" />
            <button type="submit" disabled={index === 0} className="rounded-full border border-ink/15 px-2 py-1 text-[10px] font-medium hover:bg-ink/5 disabled:opacity-35">
              ↑
            </button>
          </form>
          <form action={moveModelImageAction}>
            <input type="hidden" name="imageId" value={image.id} />
            <input type="hidden" name="modelId" value={modelId} />
            <input type="hidden" name="direction" value="down" />
            <button type="submit" disabled={index === total - 1} className="rounded-full border border-ink/15 px-2 py-1 text-[10px] font-medium hover:bg-ink/5 disabled:opacity-35">
              ↓
            </button>
          </form>
          <form action={deleteModelImageAction} className="ml-auto">
            <input type="hidden" name="imageId" value={image.id} />
            <input type="hidden" name="modelId" value={modelId} />
            <button type="submit" className="rounded-full border border-danger/25 px-2 py-1 text-[10px] font-medium text-danger hover:bg-danger/8">
              Supprimer
            </button>
          </form>
        </div>
        {thumb ? null : <p className="text-[10px] text-danger">Fichier manquant.</p>}
      </div>
    </li>
  );
}
