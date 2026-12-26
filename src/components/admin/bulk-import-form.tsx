"use client";

import { useRef, useState } from "react";
import { bulkImportDesignsAction } from "@/app/(admin)/admin/actions";
import { Upload, X } from "@/components/ui/icons";

/**
 * Quick-add dropzone. Default mode groups every dropped image into ONE design
 * (a gallery, each image keeping its own kind / angle / caption). Switching to
 * "separate" keeps the old one-design-per-image workflow.
 */

const KINDS: [string, string][] = [
  ["mockup", "Mockup laptop"],
  ["artwork", "Illustration"],
  ["detail", "Détail"],
  ["lifestyle", "Mise en scène"],
];

const ANGLES: [string, string][] = [
  ["three_quarter", "3/4"],
  ["flat", "À plat"],
  ["lid_back", "Dos du capot"],
  ["front", "Face"],
  ["top", "Dessus"],
  ["inner_deck", "Côté intérieur"],
  ["side", "Profil"],
  ["closeup", "Gros plan"],
];

type Item = { file: File; kind: string; angle: string; alt: string };

const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-[12px]";
const smallInput = "h-8 w-full rounded-lg border border-ink/15 bg-white px-2 text-[11px]";

function titleFromFile(name: string): string {
  const base = name.replace(/\.[A-Za-z0-9]+$/, "");
  try {
    return decodeURIComponent(base).replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  } catch {
    return base.replace(/[_-]+/g, " ").trim().slice(0, 80);
  }
}

export function BulkImportForm({ categories }: { categories: [string, string][] }) {
  const [mode, setMode] = useState<"group" | "separate">("group");
  const [items, setItems] = useState<Item[]>([]);
  const [titleFr, setTitleFr] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const mirror = (next: Item[]) => {
    const dt = new DataTransfer();
    for (const it of next) dt.items.add(it.file);
    if (inputRef.current) inputRef.current.files = dt.files;
  };

  const syncFiles = (list: FileList | null) => {
    if (!list) return;
    const seen = new Set(items.map((it) => `${it.file.name}:${it.file.size}`));
    const added = [...list]
      .filter((f) => f.type.startsWith("image/") && !seen.has(`${f.name}:${f.size}`))
      .map<Item>((file) => ({ file, kind: "mockup", angle: "three_quarter", alt: "" }));
    const next = [...items, ...added].slice(0, 20);
    if (items.length === 0 && added.length > 0 && !titleFr) {
      setTitleFr(titleFromFile(added[0].file.name));
    }
    setItems(next);
    mirror(next);
  };

  const removeAt = (index: number) => {
    const next = items.filter((_, j) => j !== index);
    setItems(next);
    mirror(next);
  };

  const patchAt = (index: number, patch: Partial<Item>) => {
    setItems((prev) => prev.map((it, j) => (j === index ? { ...it, ...patch } : it)));
  };

  return (
    <form action={bulkImportDesignsAction} className="space-y-3">
      <fieldset className="grid gap-1.5 sm:grid-cols-2">
        <legend className="sr-only">Mode d&apos;import</legend>
        <label
          className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-[11.5px] leading-snug ${
            mode === "group" ? "border-ink bg-lime/40" : "border-ink/15 bg-white"
          }`}
        >
          <input
            type="radio"
            name="mode"
            value="group"
            checked={mode === "group"}
            onChange={() => setMode("group")}
            className="mt-0.5 accent-[#101418]"
          />
          <span>
            <span className="block font-semibold">Un seul design</span>
            <span className="text-muted">Toutes les images dans sa galerie, avec type, angle et légende par image.</span>
          </span>
        </label>
        <label
          className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-[11.5px] leading-snug ${
            mode === "separate" ? "border-ink bg-lime/40" : "border-ink/15 bg-white"
          }`}
        >
          <input
            type="radio"
            name="mode"
            value="separate"
            checked={mode === "separate"}
            onChange={() => setMode("separate")}
            className="mt-0.5 accent-[#101418]"
          />
          <span>
            <span className="block font-semibold">Un design par image</span>
            <span className="text-muted">Chaque fichier crée son propre produit (titre = nom du fichier).</span>
          </span>
        </label>
      </fieldset>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          syncFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          dragging ? "border-lime bg-lime/10" : "border-ink/25 bg-paper-2"
        }`}
      >
        <Upload size={22} className="mx-auto text-muted" />
        <p className="mt-2 text-[12px] font-semibold">Glissez vos images ici</p>
        <p className="mt-0.5 text-[10.5px] text-muted">JPG, PNG ou WebP · 20 fichiers max · 10 Mo par fichier</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-3 h-9 rounded-full border-[1.5px] border-ink bg-white px-4 text-[11.5px] font-bold text-ink hover:bg-lime"
        >
          Choisir des fichiers
        </button>
        <input
          ref={inputRef}
          name="files"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(e) => syncFiles(e.target.files)}
        />
      </div>

      {items.length > 0 ? (
        <ul className="max-h-80 space-y-1.5 overflow-y-auto rounded-xl border border-ink/10 bg-white p-2">
          {items.map((it, i) => (
            <li key={`${it.file.name}:${it.file.size}:${i}`} className="rounded-lg bg-paper-2 px-2 py-1.5">
              <div className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded bg-ink font-mono text-[9px] font-bold text-white">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-[11.5px]">{it.file.name}</span>
                <span className="shrink-0 font-mono text-[9.5px] text-muted">
                  {(it.file.size / 1024 / 1024).toFixed(1)} Mo
                </span>
                <button
                  type="button"
                  aria-label={`Retirer ${it.file.name}`}
                  onClick={() => removeAt(i)}
                  className="shrink-0 rounded p-0.5 text-muted hover:text-danger"
                >
                  <X size={13} />
                </button>
              </div>
              {mode === "group" ? (
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-[1fr_1fr_1.5fr]">
                  <select
                    name={`kind_${i}`}
                    value={it.kind}
                    onChange={(e) => patchAt(i, { kind: e.target.value })}
                    aria-label={`Type de l'image ${i + 1}`}
                    className={smallInput}
                  >
                    {KINDS.map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    name={`angle_${i}`}
                    value={it.angle}
                    onChange={(e) => patchAt(i, { angle: e.target.value })}
                    aria-label={`Angle de l'image ${i + 1}`}
                    className={smallInput}
                  >
                    {ANGLES.map(([a, label]) => (
                      <option key={a} value={a}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    name={`alt_${i}`}
                    value={it.alt}
                    onChange={(e) => patchAt(i, { alt: e.target.value })}
                    maxLength={160}
                    placeholder="Légende (alt)"
                    aria-label={`Légende de l'image ${i + 1}`}
                    className={`${smallInput} col-span-2 sm:col-span-1`}
                  />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {mode === "group" ? (
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="block text-[10.5px] font-medium text-muted">
            Titre FR
            <input
              name="titleFr"
              required
              value={titleFr}
              onChange={(e) => setTitleFr(e.target.value)}
              maxLength={80}
              placeholder="Monolith"
              className={`${input} mt-1`}
            />
          </label>
          <label className="block text-[10.5px] font-medium text-muted">
            Titre AR
            <input
              name="titleAr"
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
              maxLength={80}
              dir="rtl"
              placeholder="اختياري — Titre FR par défaut"
              className={`${input} mt-1`}
            />
          </label>
          <label className="block text-[10.5px] font-medium text-muted">
            Titre EN
            <input
              name="titleEn"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              maxLength={80}
              placeholder="Optionnel — Titre FR par défaut"
              className={`${input} mt-1`}
            />
          </label>
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <select name="category" className={input} aria-label="Catégorie">
          {categories.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <input name="basePrice" type="number" min={0} step={50} defaultValue={2800} placeholder="Prix DZD" className={input} aria-label="Prix" />
      </div>
      <input name="artist" maxLength={120} placeholder="Artiste / auteur (optionnel)" className={input} />

      <label className="flex items-start gap-2 rounded-xl bg-warning/8 p-3 text-[11px] leading-relaxed text-warning">
        <input type="checkbox" name="licenseConfirmed" className="mt-0.5 accent-[#101418]" />
        Je confirme détenir les droits d&apos;utilisation commerciale de ces images. Sans confirmation, les designs sont
        enregistrés en brouillon non publiés.
      </label>

      <button
        type="submit"
        disabled={items.length === 0}
        className="h-10 w-full rounded-full bg-ink text-[12px] font-bold text-white disabled:opacity-40"
      >
        {items.length === 0
          ? mode === "group"
            ? "Créer un design"
            : "Créer des designs"
          : mode === "group"
            ? `Créer 1 design · ${items.length} image${items.length > 1 ? "s" : ""}`
            : `Créer ${items.length} design${items.length > 1 ? "s" : ""}`}
      </button>
    </form>
  );
}
