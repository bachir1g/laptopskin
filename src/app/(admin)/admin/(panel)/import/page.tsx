import { requireAdmin } from "@/lib/admin";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { ImportDesignForm } from "@/components/admin/import-design-form";
import { BulkImportForm } from "@/components/admin/bulk-import-form";
import { fr } from "@/lib/i18n/fr";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  fields: "Titres et catégorie requis.",
  file: "Choisissez un fichier ou une URL.",
  file_too_large: "Fichier trop volumineux (10 Mo max).",
  type: "Format non supporté (JPG, PNG ou WebP, minimum 600×400).",
  invalid_url: "URL invalide ou non autorisée (adresse interne bloquée).",
  download_failed: "Téléchargement impossible depuis cette URL.",
  too_many_redirects: "Trop de redirections.",
  too_many_files: "20 fichiers maximum par envoi.",
};

export default async function ImportDesignsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; failed?: string; error?: string }>;
}) {
  await requireAdmin(["owner", "admin"]);
  const { saved, failed, error } = await searchParams;
  const categories = Object.entries(fr.categories).filter(([key]) => key !== "custom");

  const notice =
    saved && failed
      ? `${saved} design(s) créé(s), ${failed} fichier(s) ignoré(s).`
      : saved && Number(saved) > 1
        ? `${saved} designs créés.`
        : undefined;

  return (
    <div>
      <AdminHeader
        title="Importer des designs"
        subtitle="Ajout rapide en lot, fichier unique ou URL · optimisation WebP, licence et publication contrôlées"
      />
      <Flash saved={!!saved} error={error ? (ERROR_MESSAGES[error] ?? "Import impossible.") : undefined} notice={notice} />
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card title="Ajout rapide · plusieurs images">
            <BulkImportForm categories={categories} />
            <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
              Par défaut, toutes les images forment <strong>un seul design</strong> : chaque image garde son type
              (mockup, illustration…), son angle et sa légende dans la galerie. Choisissez « Un design par image »
              pour créer un produit distinct par fichier (le titre vient alors du nom du fichier).
            </p>
          </Card>
          <Card title="Nouveau design · fichier unique ou URL">
            <ImportDesignForm categories={categories} />
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Règles d'import">
            <ul className="list-disc space-y-1.5 ps-4 text-[11.5px] leading-relaxed text-muted">
              <li>Formats acceptés : JPG, PNG, WebP (détection du contenu réel, pas seulement l&apos;extension).</li>
              <li>Images redimensionnées en WebP pour la fiche produit et la galerie.</li>
              <li>Les URL internes / adresses privées sont bloquées (SSRF).</li>
              <li>Pas de scraping de sites protégés, uniquement des fichiers que vous avez le droit d&apos;utiliser.</li>
              <li>Sans confirmation de licence, le design reste en brouillon et n&apos;est pas visible en boutique.</li>
              <li>La source et la licence sont enregistrées avec le design.</li>
            </ul>
          </Card>
          <Card title="Après l'import">
            <p className="text-[11.5px] leading-relaxed text-muted">
              Le design apparaît dans Designs avec son aperçu. Vous pouvez y ajuster le prix, le badge, le mettre en
              vedette, ajouter des photos à la galerie, le publier ou l&apos;archiver. La compatibilité avec les modèles
              dépend des gabarits mesurés du catalogue.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
