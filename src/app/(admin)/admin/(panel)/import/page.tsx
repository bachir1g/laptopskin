import { requireAdmin } from "@/lib/admin";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { ImportDesignForm } from "@/components/admin/import-design-form";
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
};

export default async function ImportDesignsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin(["owner", "admin"]);
  const { saved, error } = await searchParams;
  const categories = Object.entries(fr.categories).filter(([key]) => key !== "custom");

  return (
    <div>
      <AdminHeader title="Importer un design" subtitle="Fichier, URL directe, optimisation 1200×800 WebP, licence et publication contrôlée" />
      <Flash saved={!!saved} error={error ? (ERROR_MESSAGES[error] ?? "Import impossible.") : undefined} />
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card title="Nouveau design">
          <ImportDesignForm categories={categories} />
        </Card>
        <div className="space-y-4">
          <Card title="Règles d'import">
            <ul className="list-disc space-y-1.5 ps-4 text-[11.5px] leading-relaxed text-muted">
              <li>Formats acceptés : JPG, PNG, WebP (détection du contenu réel, pas seulement l&apos;extension).</li>
              <li>Image redimensionnée en 1200×800 WebP pour la fiche produit.</li>
              <li>Les URL internes / adresses privées sont bloquées (SSRF).</li>
              <li>Pas de scraping de sites protégés, uniquement des fichiers que vous avez le droit d&apos;utiliser.</li>
              <li>Sans confirmation de licence, le design reste en brouillon et n&apos;est pas visible en boutique.</li>
              <li>La source et la licence sont enregistrées avec le design.</li>
            </ul>
          </Card>
          <Card title="Après l'import">
            <p className="text-[11.5px] leading-relaxed text-muted">
              Le design apparaît dans Designs avec son aperçu laptop. Vous pouvez y ajuster le prix, le badge, le mettre en vedette,
              le publier ou l&apos;archiver. La compatibilité avec les modèles dépend des gabarits mesurés du catalogue.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
