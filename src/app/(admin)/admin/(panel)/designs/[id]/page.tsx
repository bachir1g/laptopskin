import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { all, get } from "@/lib/db";
import { formatDZD } from "@/lib/money";
import { fr } from "@/lib/i18n/fr";
import {
  IMAGE_ANGLES,
  IMAGE_KINDS,
  getDesignImages,
  type DesignImageRow,
} from "@/lib/design-images";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { ChevronLeft } from "@/components/ui/icons";
import { DesignArt } from "@/components/ui/design-visual";
import { mediaUrl } from "@/lib/media-storage";
import {
  deleteDesignImageAction,
  moveDesignImageAction,
  saveDesignDetailsAction,
  setPrimaryDesignImageAction,
  updateDesignImageAction,
  uploadDesignImagesAction,
} from "@/app/(admin)/admin/design-image-actions";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  fields: "Titres et catégorie requis.",
  price: "Prix de base invalide.",
  compare: "Le prix barré doit être supérieur au prix de vente.",
  files: "Aucun fichier reconnu. Ajoutez au moins une image.",
  too_many_files: "12 images maximum par envoi.",
  file_too_large: "Fichier trop volumineux (20 Mo max par image).",
  type: "Format non supporté (JPG, PNG ou WebP).",
  too_small: "Image trop petite pour ce type. Vérifiez les dimensions minimales.",
  encode_failed: "Traitement impossible, réessayez.",
  notfound: "Produit introuvable.",
  print_reject: "Image enregistrée, mais l'illustration est trop basse pour l'impression.",
};

const KIND_LABELS: Record<string, string> = {
  artwork: "Illustration",
  mockup: "Mockup laptop",
  detail: "Détail",
  lifestyle: "Mise en scène",
};

const ANGLE_LABELS: Record<string, string> = {
  flat: "À plat",
  lid_back: "Dos du capot",
  three_quarter: "3/4",
  front: "Face",
  top: "Dessus",
  inner_deck: "Côté intérieur",
  side: "Profil",
  closeup: "Gros plan",
};

function src(path: string | null | undefined): string {
  return mediaUrl(path);
}

export default async function AdminDesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    saved?: string;
    saved_image?: string;
    deleted_image?: string;
    notice?: string;
    error?: string;
    failed?: string;
  }>;
}) {
  await requireAdmin(["owner", "admin"]);
  const { id } = await params;
  const { saved, saved_image, deleted_image, notice, error, failed } = await searchParams;

  const designId = Number(id);
  if (!Number.isInteger(designId)) notFound();

  const design = await get<{
    id: number;
    product_id: number;
    slug: string;
    title_fr: string;
    title_ar: string;
    title_en: string;
    category: string;
    palette: string;
    svg: string;
    artist: string | null;
    license: string;
    license_note: string | null;
    image_source: string | null;
    base_price: number;
    compare_at_price: number | null;
    badge: string | null;
    is_featured: number;
    is_active: number;
    popularity: number;
    description_fr: string | null;
    description_ar: string | null;
    description_en: string | null;
  }>(
    `SELECT d.id, p.id AS product_id, d.slug, d.title_fr, d.title_ar, d.title_en, d.category, d.palette,
            d.svg, d.artist, d.license, d.license_note, d.image_source,
            p.base_price, p.compare_at_price, p.badge, p.is_featured, p.is_active, d.popularity,
            d.description_fr, d.description_ar, d.description_en
       FROM designs d JOIN products p ON p.design_id = d.id
      WHERE d.id = ?`,
    designId,
  );
  if (!design) notFound();

  const images = await getDesignImages(designId);
  const input = "h-9 rounded-lg border border-ink/15 bg-white px-2.5 text-[12px]";
  const smallInput = "h-8 rounded-lg border border-ink/15 bg-white px-2 text-[11px]";

  const flashError = error ? (ERROR_MESSAGES[error] ?? "Opération impossible.") : undefined;
  const flashSaved = !!saved || !!saved_image || !!deleted_image;

  return (
    <div>
      <AdminHeader
        title={design.title_fr}
        subtitle={`${design.category} · ${design.slug} · ${formatDZD(design.base_price, "fr")}`}
        actions={
          <div className="flex items-center gap-2">
            <Link
              href={`/admin/designs`}
              className="flex h-9 items-center gap-1 rounded-full border border-ink/15 px-3 text-[12px] font-medium hover:bg-ink/5"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Catalogue
            </Link>
            <Link
              href={`/fr/product/${design.slug}`}
              target="_blank"
              className="h-9 rounded-full bg-ink px-4 text-[12px] font-semibold text-white"
            >
              Voir en boutique
            </Link>
          </div>
        }
      />

      <Flash
        saved={flashSaved}
        error={flashError}
        notice={saved && Number(saved) > 0 ? `${saved} image(s) ajoutée(s) à la galerie.` : undefined}
      />

      {failed && Number(failed) > 0 ? (
        <div className="mb-4 rounded-xl border border-warning/25 bg-warning/8 px-4 py-2.5 text-[12.5px] font-medium text-warning">
          {failed} fichier(s) ignoré(s) : format ou dimensions insuffisantes pour le type choisi.
        </div>
      ) : null}

      {notice === "print_warning" ? (
        <div className="mb-4 rounded-xl border border-[#C9A227]/30 bg-[#C9A227]/8 px-4 py-2.5 text-[12.5px] font-medium text-[#8A6D12]">
          Illustration enregistrée, mais résolution insuffisante pour un rendu net à l&apos;impression.
          Préférez 2400 px minimum sur le plus grand côté (300 DPI).
        </div>
      ) : null}
      {notice === "print_reject" ? (
        <div className="mb-4 rounded-xl border border-danger/25 bg-danger/8 px-4 py-2.5 text-[12.5px] font-medium text-danger">
          Une illustration trop basse a été enregistrée. Elle reste visible en boutique mais ne doit pas
          partir en production tant que la résolution n&apos;est pas corrigée.
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
        {/* ------------------------------------------------ gallery */}
        <div className="space-y-4">
          <Card
            title={`Galerie · ${images.length} image${images.length > 1 ? "s" : ""}`}
            actions={<span className="text-[11px] text-muted">JPG · PNG · WebP</span>}
          >
            <form action={uploadDesignImagesAction} className="space-y-2.5 rounded-xl border border-dashed border-ink/20 bg-ink/[0.02] p-3">
              <input type="hidden" name="designId" value={designId} />
              <div className="grid gap-2 sm:grid-cols-3">
                <label className="block text-[10.5px] font-medium text-muted">
                  Type
                  <select name="kind" defaultValue="mockup" className={`${input} mt-1 w-full`}>
                    {IMAGE_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {KIND_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[10.5px] font-medium text-muted">
                  Angle
                  <select name="angle" defaultValue="three_quarter" className={`${input} mt-1 w-full`}>
                    {IMAGE_ANGLES.map((a) => (
                      <option key={a} value={a}>
                        {ANGLE_LABELS[a]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[10.5px] font-medium text-muted">
                  Légende (optionnel)
                  <input name="alt" maxLength={160} placeholder="Skin sur capot fermé" className={`${input} mt-1 w-full`} />
                </label>
              </div>
              <label className="block text-[11px] text-muted">
                Images (jusqu&apos;à 12 par envoi)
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
                  Première image mise en avant
                </label>
                <button
                  type="submit"
                  className="h-9 rounded-full bg-lime px-5 text-[12px] font-bold text-ink"
                >
                  Ajouter à la galerie
                </button>
              </div>
              <p className="text-[10px] leading-relaxed text-muted">
                L&apos;illustration est jugée sur sa résolution d&apos;impression ; les mockups et photos de
                présentation ne sont jugés que sur leur rendu écran. Rien n&apos;est écrasé : chaque envoi
                devient une nouvelle image.
              </p>
            </form>

            {images.length === 0 ? (
              <div className="mt-4 rounded-xl border border-ink/10 bg-ink/[0.02] px-4 py-8 text-center">
                <p className="text-[12.5px] font-medium">Aucune image pour l&apos;instant</p>
                <p className="mt-1 text-[11px] text-muted">
                  Tant que la galerie est vide, la boutique affiche le mockup vectoriel par défaut.
                </p>
              </div>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {images.map((img, index) => (
                  <GalleryItem
                    key={img.id}
                    image={img}
                    designId={designId}
                    index={index}
                    total={images.length}
                    input={smallInput}
                  />
                ))}
              </ul>
            )}
          </Card>

          <Card title="Aperçu boutique">
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-40 overflow-hidden rounded-xl border border-ink/10">
                <DesignArt svg={design.svg} alt={design.title_fr} />
              </div>
              <div className="min-w-0 flex-1 text-[12px]">
                <p className="font-semibold">{design.title_fr}</p>
                <p className="text-muted" dir="rtl">
                  {design.title_ar}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {images.length} image{images.length > 1 ? "s" : ""} en galerie ·{" "}
                  {images.filter((i) => i.is_primary === 1).length} en avant
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* ------------------------------------------------ details */}
        <div className="space-y-4">
          <Card title="Fiche produit">
            <form action={saveDesignDetailsAction} className="space-y-2">
              <input type="hidden" name="designId" value={designId} />

              <label className="block text-[10.5px] font-medium text-muted">
                Titre FR
                <input name="titleFr" required defaultValue={design.title_fr} maxLength={80} className={`${input} mt-1 w-full`} />
              </label>
              <label className="block text-[10.5px] font-medium text-muted">
                Titre AR
                <input name="titleAr" required defaultValue={design.title_ar} maxLength={80} dir="rtl" className={`${input} mt-1 w-full`} />
              </label>
              <label className="block text-[10.5px] font-medium text-muted">
                Titre EN
                <input name="titleEn" required defaultValue={design.title_en} maxLength={80} className={`${input} mt-1 w-full`} />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block text-[10.5px] font-medium text-muted">
                  Catégorie
                  <select name="category" defaultValue={design.category} className={`${input} mt-1 w-full`}>
                    {Object.entries(fr.categories)
                      .filter(([k]) => k !== "custom")
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="block text-[10.5px] font-medium text-muted">
                  Badge
                  <input name="badge" defaultValue={design.badge ?? ""} maxLength={30} placeholder="Nouveau" className={`${input} mt-1 w-full`} />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block text-[10.5px] font-medium text-muted">
                  Prix (DZD)
                  <input name="basePrice" type="number" min={0} step={50} required defaultValue={design.base_price} className={`${input} mt-1 w-full`} />
                </label>
                <label className="block text-[10.5px] font-medium text-muted">
                  Prix barré
                  <input name="compareAt" type="number" min={0} step={50} defaultValue={design.compare_at_price ?? ""} className={`${input} mt-1 w-full`} />
                </label>
              </div>

              <label className="block text-[10.5px] font-medium text-muted">
                Description FR
                <textarea name="descriptionFr" rows={3} defaultValue={design.description_fr ?? ""} className="mt-1 w-full rounded-lg border border-ink/15 bg-white p-2 text-[12px]" />
              </label>
              <label className="block text-[10.5px] font-medium text-muted">
                Description AR
                <textarea name="descriptionAr" rows={3} defaultValue={design.description_ar ?? ""} dir="rtl" className="mt-1 w-full rounded-lg border border-ink/15 bg-white p-2 text-[12px]" />
              </label>
              <label className="block text-[10.5px] font-medium text-muted">
                Description EN
                <textarea name="descriptionEn" rows={3} defaultValue={design.description_en ?? ""} className="mt-1 w-full rounded-lg border border-ink/15 bg-white p-2 text-[12px]" />
              </label>

              <label className="block text-[10.5px] font-medium text-muted">
                Artiste
                <input name="artist" defaultValue={design.artist ?? ""} maxLength={120} className={`${input} mt-1 w-full`} />
              </label>
              <label className="block text-[10.5px] font-medium text-muted">
                Note de licence
                <input name="licenseNote" defaultValue={design.license_note ?? ""} maxLength={500} className={`${input} mt-1 w-full`} />
              </label>

              <div className="flex flex-wrap gap-4 border-t border-ink/8 pt-2.5 text-[11.5px]">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" name="featured" defaultChecked={design.is_featured === 1} className="accent-[#101418]" />
                  En vedette
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" name="active" defaultChecked={design.is_active === 1} className="accent-[#101418]" />
                  Publié
                </label>
              </div>

              <button type="submit" className="h-10 w-full rounded-full bg-ink text-[12.5px] font-semibold text-white">
                Enregistrer la fiche
              </button>
            </form>
          </Card>

          <Card title="Origine & licence">
            <dl className="space-y-1.5 text-[11.5px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Licence</dt>
                <dd className="font-medium">{design.license}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Source</dt>
                <dd className="truncate font-medium" title={design.image_source ?? ""}>
                  {design.image_source ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Popularité</dt>
                <dd className="font-medium">{design.popularity}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Slug</dt>
                <dd className="font-mono text-[11px]">{design.slug}</dd>
              </div>
            </dl>
            <p className="mt-2.5 text-[10px] leading-relaxed text-muted">
              Un design non original ou sous licence doit rester en brouillon tant que la licence
              n&apos;est pas confirmée.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function GalleryItem({
  image,
  designId,
  index,
  total,
  input,
}: {
  image: DesignImageRow;
  designId: number;
  index: number;
  total: number;
  input: string;
}) {
  const thumb = src(image.thumb_path) || src(image.path);
  const full = src(image.path);

  return (
    <li className="overflow-hidden rounded-xl border border-ink/10 bg-white">
      <div className="relative aspect-[4/3] bg-ink/5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={full} alt={image.alt ?? `${KIND_LABELS[image.kind]} ${ANGLE_LABELS[image.angle]}`} className="h-full w-full object-cover" loading="lazy" />
        <div className="absolute left-1.5 top-1.5 flex gap-1">
          {image.is_primary === 1 ? (
            <span className="rounded-full bg-lime px-2 py-0.5 text-[9.5px] font-bold text-ink">AVANT</span>
          ) : null}
          <span className="rounded-full bg-ink/85 px-2 py-0.5 text-[9.5px] font-medium text-white">
            {KIND_LABELS[image.kind]} · {ANGLE_LABELS[image.angle]}
          </span>
        </div>
        <span className="absolute bottom-1.5 right-1.5 rounded-full bg-ink/70 px-1.5 py-0.5 text-[9px] font-medium text-white">
          {image.width}×{image.height}
        </span>
      </div>

      <div className="space-y-2 p-2.5">
        <form action={updateDesignImageAction} className="space-y-1.5">
          <input type="hidden" name="imageId" value={image.id} />
          <input type="hidden" name="designId" value={designId} />
          <div className="grid grid-cols-2 gap-1.5">
            <select name="kind" defaultValue={image.kind} aria-label="Type" className={`${input} h-7 w-full text-[10.5px]`}>
              {IMAGE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
            <select name="angle" defaultValue={image.angle} aria-label="Angle" className={`${input} h-7 w-full text-[10.5px]`}>
              {IMAGE_ANGLES.map((a) => (
                <option key={a} value={a}>
                  {ANGLE_LABELS[a]}
                </option>
              ))}
            </select>
          </div>
          <input name="alt" defaultValue={image.alt ?? ""} maxLength={160} placeholder="Légende" aria-label="Légende" className={`${input} h-7 w-full text-[10.5px]`} />
          <input type="hidden" name="altAr" value={image.alt_ar ?? ""} />
          <input type="hidden" name="altFr" value={image.alt_fr ?? ""} />
          <input type="hidden" name="altEn" value={image.alt_en ?? ""} />
          <input type="hidden" name="sort" value={image.sort} />
          <button type="submit" className="h-7 w-full rounded-full bg-ink/8 text-[10.5px] font-semibold">
            Mettre à jour
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1">
          {image.is_primary !== 1 ? (
            <form action={setPrimaryDesignImageAction}>
              <input type="hidden" name="imageId" value={image.id} />
              <input type="hidden" name="designId" value={designId} />
              <button type="submit" className="rounded-full border border-ink/15 px-2 py-1 text-[10px] font-medium hover:bg-ink/5">
                Avant
              </button>
            </form>
          ) : null}

          <form action={moveDesignImageAction}>
            <input type="hidden" name="imageId" value={image.id} />
            <input type="hidden" name="designId" value={designId} />
            <input type="hidden" name="direction" value="up" />
            <button type="submit" disabled={index === 0} className="rounded-full border border-ink/15 px-2 py-1 text-[10px] font-medium hover:bg-ink/5 disabled:opacity-35">
              ↑
            </button>
          </form>
          <form action={moveDesignImageAction}>
            <input type="hidden" name="imageId" value={image.id} />
            <input type="hidden" name="designId" value={designId} />
            <input type="hidden" name="direction" value="down" />
            <button type="submit" disabled={index === total - 1} className="rounded-full border border-ink/15 px-2 py-1 text-[10px] font-medium hover:bg-ink/5 disabled:opacity-35">
              ↓
            </button>
          </form>

          <form action={deleteDesignImageAction} className="ml-auto">
            <input type="hidden" name="imageId" value={image.id} />
            <input type="hidden" name="designId" value={designId} />
            <button type="submit" className="rounded-full border border-danger/25 px-2 py-1 text-[10px] font-medium text-danger hover:bg-danger/8">
              Supprimer
            </button>
          </form>
        </div>
        {thumb ? null : <p className="text-[10px] text-danger">Fichier manquant sur le disque.</p>}
      </div>
    </li>
  );
}
