"use client";

import { useState } from "react";
import { importDesignAction } from "@/app/(admin)/admin/actions";
import { ImageIcon, Upload } from "@/components/ui/icons";

export function ImportDesignForm({ categories }: { categories: [string, string][] }) {
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [urlValue, setUrlValue] = useState("");
  const [previewError, setPreviewError] = useState(false);
  const preview = filePreview ?? (urlValue.trim() ? urlValue.trim() : null);
  const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-[12px]";

  return (
    <form action={importDesignAction} className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <input name="titleFr" required maxLength={80} placeholder="Titre FR" className={input} />
        <input name="titleAr" required maxLength={80} placeholder="العنوان AR" dir="rtl" className={input} />
        <input name="titleEn" required maxLength={80} placeholder="Title EN" className={input} />
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <select name="category" className={input} aria-label="Catégorie">
          {categories.map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <input name="basePrice" type="number" min={0} step={50} defaultValue={2800} placeholder="Prix DZD" className={input} aria-label="Prix" />
        <input name="artist" maxLength={120} placeholder="Artiste / auteur" className={input} />
      </div>

      <fieldset className="rounded-xl border border-ink/15 p-3">
        <legend className="px-1 text-[11px] font-semibold">Source 1 · Fichier de l&apos;ordinateur</legend>
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-ink/25 px-3 text-[11.5px] text-muted hover:border-ink/50">
          <Upload size={14} />
          <span className="truncate">JPG, PNG ou WebP · 10 Mo max</span>
          <input
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setFilePreview(f ? URL.createObjectURL(f) : null);
              setPreviewError(false);
            }}
          />
        </label>
      </fieldset>

      <fieldset className="rounded-xl border border-ink/15 p-3">
        <legend className="px-1 text-[11px] font-semibold">Source 2 · URL directe d&apos;une image</legend>
        <input
          name="sourceUrl"
          type="url"
          placeholder="https://exemple.com/image.jpg"
          value={urlValue}
          onChange={(e) => {
            setUrlValue(e.target.value);
            setPreviewError(false);
          }}
          className={input}
          dir="ltr"
        />
        <p className="mt-1 text-[10px] text-muted">Seules les sources dont vous détenez les droits doivent être importées.</p>
      </fieldset>

      <div className="grid gap-2 sm:grid-cols-2">
        <input name="sourceName" maxLength={200} placeholder="Nom de la source (ex. Unsplash)" className={input} />
        <input name="licenseNote" maxLength={500} placeholder="Licence / autorisation (ex. CC0, achat)" className={input} />
      </div>

      <div className="overflow-hidden rounded-xl border border-dashed border-ink/20 bg-paper-2">
        <div className="aspect-[3/2]">
          {preview && !previewError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Aperçu" className="h-full w-full object-cover" onError={() => setPreviewError(true)} />
          ) : (
            <p className="grid h-full place-items-center gap-1 text-center text-[11px] text-muted">
              <ImageIcon size={20} className="mx-auto" />
              Aperçu de l&apos;image
            </p>
          )}
        </div>
      </div>
      {previewError ? <p className="text-[11px] text-danger">Impossible de charger l&apos;aperçu de cette URL.</p> : null}
      {urlValue && filePreview ? <p className="text-[10px] text-muted">Le fichier sera utilisé en priorité sur l&apos;URL.</p> : null}

      <label className="flex items-start gap-2 rounded-xl bg-warning/8 p-3 text-[11px] leading-relaxed text-warning">
        <input type="checkbox" name="licenseConfirmed" className="mt-0.5 accent-[#101418]" />
        Je confirme détenir les droits d&apos;utilisation commerciale de cette image. Sans confirmation, le design est enregistré en brouillon non publié.
      </label>

      <button type="submit" className="h-10 w-full rounded-full bg-lime text-[12px] font-bold text-ink">
        Importer et enregistrer
      </button>
    </form>
  );
}
