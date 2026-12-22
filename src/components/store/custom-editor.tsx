"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatDZD } from "@/lib/money";
import { CUSTOM_BASE_PRICE } from "@/lib/pricing";
import {
  buildPrintSpec,
  validateArtwork,
  COVERAGE_LABELS,
  type ArtworkMeta,
  type PrintSpec,
  type TemplateCoverage,
} from "@/lib/print";
import { useCart, useToast } from "./providers";
import {
  Check,
  CircleCheck,
  Eye,
  EyeOff,
  ImageIcon,
  Info,
  Layers,
  Plus,
  Redo,
  Rotate,
  Trash,
  Undo,
  Upload,
  AlertTriangle,
  Download,
} from "@/components/ui/icons";

export type EditorCoverage = {
  coverage: string;
  is_available: number;
  artwork_width_mm: number | null;
  artwork_height_mm: number | null;
  bleed_mm: number;
  safe_margin_mm: number;
  tolerance_mm: number;
};

export type EditorModel = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  status: string;
  template: {
    id: number;
    version: string;
    status: string;
    source: string | null;
    coverages: EditorCoverage[];
  } | null;
};

export type EditorMaterial = { id: number; name: string; delta: number; finish: string };

type LayerBase = { id: string; x: number; y: number; rotation: number };
type ImageLayer = LayerBase & {
  type: "image";
  src: string;
  artworkPath: string;
  widthMm: number;
  aspect: number;
  meta: ArtworkMeta;
  renderable: boolean;
  name: string;
};
type TextLayer = LayerBase & { type: "text"; text: string; color: string; fontSizeMm: number };
type Layer = ImageLayer | TextLayer;

type Snapshot = { layers: Layer[]; bg: string };
type Draft = {
  id: string;
  name: string;
  updatedAt: string;
  modelId: number | "";
  coverage: string;
  materialId: number;
  bg: string;
  layers: Layer[];
};

const DRAFTS_KEY = "lamsa_custom_drafts_v1";

export function CustomEditor({
  locale,
  dict,
  models,
  materials,
  coveragePrices,
  initialModelSlug,
}: {
  locale: Locale;
  dict: Dictionary;
  models: EditorModel[];
  materials: EditorMaterial[];
  coveragePrices: Record<string, number>;
  initialModelSlug?: string;
}) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const initialModel = (initialModelSlug ? models.find((m) => m.slug === initialModelSlug) : undefined) ?? models[0];
  const [modelId, setModelId] = useState<number | "">(initialModel?.id ?? "");
  const [coverage, setCoverage] = useState("top_lid");
  const [materialId, setMaterialId] = useState(materials[0]?.id ?? 0);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bg, setBg] = useState("#101418");
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [guides, setGuides] = useState(true);
  const [textInput, setTextInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [addError, setAddError] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [draftName, setDraftName] = useState("");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; originX: number; originY: number; mmPerPx: number } | null>(null);

  const model = models.find((m) => m.id === modelId) ?? null;
  const availableCoverages = useMemo(
    () => (model?.template?.coverages ?? []).filter((c) => c.is_available === 1 && c.artwork_width_mm != null && c.artwork_height_mm != null),
    [model],
  );
  const activeCoverage = availableCoverages.some((c) => c.coverage === coverage) ? coverage : (availableCoverages[0]?.coverage ?? "");
  const coverageRow = availableCoverages.find((c) => c.coverage === activeCoverage) ?? null;
  const material = materials.find((m) => m.id === materialId) ?? materials[0];

  const spec: PrintSpec | null = useMemo(() => {
    if (!model?.template || !coverageRow) return null;
    return buildPrintSpec({
      templateId: model.template.id,
      templateVersion: model.template.version,
      templateStatus: model.template.status,
      templateSource: model.template.source,
      coverage: coverageRow as TemplateCoverage,
      materialName: material?.name ?? "",
      finish: material?.finish ?? "",
    });
  }, [model, coverageRow, material]);

  const W = spec?.artworkWidthMm ?? 300;
  const H = spec?.artworkHeightMm ?? 200;
  const selected = layers.find((l) => l.id === selectedId) ?? null;
  const validation = selected?.type === "image" && spec ? validateArtwork(selected.meta, spec) : null;
  const unitPrice = CUSTOM_BASE_PRICE + (coveragePrices[activeCoverage] ?? 0) + (material?.delta ?? 0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFTS_KEY);
      if (raw) setDrafts(JSON.parse(raw) as Draft[]);
    } catch {
      // ignore
    }
  }, []);

  const persistDrafts = (next: Draft[]) => {
    setDrafts(next);
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
  };

  const pushHistory = (snapshot: Snapshot = { layers, bg }) => {
    setHistory((h) => [...h.slice(-39), snapshot]);
    setFuture([]);
  };

  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setFuture((f) => [{ layers, bg }, ...f]);
    setHistory((h) => h.slice(0, -1));
    setLayers(prev.layers);
    setBg(prev.bg);
  };

  const redo = () => {
    const next = future[0];
    if (!next) return;
    setHistory((h) => [...h, { layers, bg }]);
    setFuture((f) => f.slice(1));
    setLayers(next.layers);
    setBg(next.bg);
  };

  const updateLayer = (id: string, patch: Record<string, unknown>, record = true) => {
    if (record) pushHistory();
    setLayers((prev) => prev.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)));
  };

  const addText = () => {
    const text = textInput.trim();
    if (!text) return;
    pushHistory();
    const id = crypto.randomUUID();
    setLayers((prev) => [...prev, { id, type: "text", x: W / 2, y: H / 2, rotation: 0, text, color: "#F4F1EA", fontSizeMm: Math.max(6, H * 0.1) }]);
    setSelectedId(id);
    setTextInput("");
  };

  const uploadFile = async (file: File) => {
    setUploading(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; path?: string; url?: string; meta?: ArtworkMeta; error?: string };
      if (!res.ok || !data.ok || !data.url || !data.path || !data.meta) {
        setUploadError(
          data.error === "unsupported_type"
            ? dict.custom.fileType
            : data.error === "file_too_large"
              ? dict.custom.fileTooLarge
              : dict.errors.generic,
        );
        return;
      }
      const meta = data.meta;
      const aspect =
        meta.widthPx && meta.heightPx
          ? meta.widthPx / meta.heightPx
          : meta.intrinsicWidthMm && meta.intrinsicHeightMm
            ? meta.intrinsicWidthMm / meta.intrinsicHeightMm
            : 1.5;
      const renderable = ["png", "jpeg", "svg", "webp"].includes(meta.kind);
      pushHistory();
      const id = crypto.randomUUID();
      setLayers((prev) => [
        ...prev,
        {
          id,
          type: "image",
          x: W / 2,
          y: H / 2,
          rotation: 0,
          src: data.url!,
          artworkPath: data.path!,
          widthMm: W * 0.72,
          aspect,
          meta,
          renderable,
          name: file.name,
        },
      ]);
      setSelectedId(id);
    } catch {
      setUploadError(dict.errors.generic);
    } finally {
      setUploading(false);
    }
  };

  const startDrag = (e: React.PointerEvent, layer: Layer) => {
    e.preventDefault();
    setSelectedId(layer.id);
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    pushHistory();
    dragRef.current = {
      id: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: layer.x,
      originY: layer.y,
      mmPerPx: W / rect.width,
    };
  };

  const moveDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) * d.mmPerPx;
    const dy = (e.clientY - d.startY) * d.mmPerPx;
    setLayers((prev) =>
      prev.map((l) =>
        l.id === d.id ? { ...l, x: clamp(d.originX + dx, -W * 0.2, W * 1.2), y: clamp(d.originY + dy, -H * 0.2, H * 1.2) } : l,
      ),
    );
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const removeSelected = () => {
    if (!selectedId) return;
    pushHistory();
    setLayers((prev) => prev.filter((l) => l.id !== selectedId));
    setSelectedId(null);
  };

  const reorder = (dir: 1 | -1) => {
    if (!selectedId) return;
    pushHistory();
    setLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === selectedId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const reset = () => {
    pushHistory();
    setLayers([]);
    setSelectedId(null);
    setBg("#101418");
  };

  const saveDraft = () => {
    if (layers.length === 0) return;
    const name = draftName.trim() || `${dict.custom.draftName} ${drafts.length + 1}`;
    const draft: Draft = {
      id: crypto.randomUUID(),
      name,
      updatedAt: new Date().toISOString(),
      modelId,
      coverage: activeCoverage,
      materialId,
      bg,
      layers,
    };
    persistDrafts([draft, ...drafts].slice(0, 20));
    setDraftName("");
    toast(dict.custom.draftSaved, "success");
  };

  const loadDraft = (d: Draft) => {
    pushHistory();
    setModelId(d.modelId);
    setCoverage(d.coverage);
    setMaterialId(d.materialId);
    setBg(d.bg);
    setLayers(d.layers);
    setSelectedId(null);
  };

  const deleteDraft = (id: string) => {
    persistDrafts(drafts.filter((d) => d.id !== id));
  };

  const svgBody = (embed: Map<string, string> | null, absolute: boolean): string => {
    const esc = (s: string) =>
      s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c] ?? c);
    const nodes = layers
      .map((l) => {
        if (l.type === "image") {
          const href = embed?.get(l.src) ?? (absolute ? `${window.location.origin}${l.src}` : l.src);
          if (!l.renderable) {
            return `<g transform="translate(${l.x} ${l.y}) rotate(${l.rotation})"><rect x="${-l.widthMm / 2}" y="${-l.widthMm / 2 / l.aspect}" width="${l.widthMm}" height="${l.widthMm / l.aspect}" fill="#DDD" stroke="#999"/><text x="0" y="0" font-size="6" text-anchor="middle" fill="#555">${esc(l.name)}</text></g>`;
          }
          return `<image href="${esc(href)}" x="${l.x - l.widthMm / 2}" y="${l.y - l.widthMm / l.aspect / 2}" width="${l.widthMm}" height="${l.widthMm / l.aspect}" preserveAspectRatio="xMidYMid slice" transform="rotate(${l.rotation} ${l.x} ${l.y})"/>`;
        }
        return `<text x="${l.x}" y="${l.y}" font-size="${l.fontSizeMm}" fill="${l.color}" text-anchor="middle" dominant-baseline="central" transform="rotate(${l.rotation} ${l.x} ${l.y})" font-family="Cairo, Inter, sans-serif">${esc(l.text)}</text>`;
      })
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/>${nodes}</svg>`;
  };

  const embedImages = async (): Promise<Map<string, string>> => {
    const embed = new Map<string, string>();
    for (const l of layers) {
      if (l.type === "image" && l.renderable) {
        try {
          const res = await fetch(l.src);
          const blob = await res.blob();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(String(fr.result));
            fr.onerror = reject;
            fr.readAsDataURL(blob);
          });
          embed.set(l.src, dataUrl);
        } catch {
          // keep external reference
        }
      }
    }
    return embed;
  };

  const exportSvg = async () => {
    const embed = await embedImages();
    download(new Blob([svgBody(embed, false)], { type: "image/svg+xml" }), `lamsa-${Date.now()}.svg`);
  };

  const exportPng = async () => {
    const embed = await embedImages();
    const svg = svgBody(embed, false);
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const width = Math.min(4096, Math.max(800, Math.round((W / 25.4) * 300)));
      canvas.width = width;
      canvas.height = Math.round(width / (W / H));
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((b) => b && download(b, `lamsa-${Date.now()}.png`), "image/png");
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const addToCart = () => {
    setAddError("");
    const imageLayer = layers.find((l): l is ImageLayer => l.type === "image");
    if (!imageLayer) {
      setAddError(`${dict.custom.upload} - ${dict.product.modelRequiredTitle}`);
      return;
    }
    if (!model || !coverageRow || !material) {
      setAddError(dict.product.selectModelFirst);
      return;
    }
    const textLayer = layers.find((l): l is TextLayer => l.type === "text" && !!l.text.trim());
    const thumbLayers = layers
      .filter((l): l is TextLayer => l.type === "text")
      .map((l) => `<text x="${l.x}" y="${l.y}" font-size="${l.fontSizeMm}" fill="${l.color}" text-anchor="middle" dominant-baseline="central">${l.text.replace(/[<>&]/g, "")}</text>`)
      .join("");
    const thumb = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/>${thumbLayers}</svg>`;
    addItem({
      key: crypto.randomUUID(),
      kind: "custom",
      title: dict.custom.title,
      svg: thumb,
      modelId: model.id,
      modelLabel: `${model.brand} · ${model.name}`,
      coverage: activeCoverage as never,
      materialId: material.id,
      materialName: material.name,
      unitPrice,
      quantity: 1,
      customText: textLayer?.text,
      artworkPath: imageLayer.artworkPath,
    });
    toast(dict.product.addedToCart, "success");
  };

  const covLabel = (key: string) => {
    const l = COVERAGE_LABELS[key];
    return l ? l[locale] : key;
  };

  const checkMessages: string[] = validation
    ? [...validation.errors, ...validation.warnings].map(
        (code) => (dict.custom.checks as Record<string, string>)[code] ?? code,
      )
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:gap-8">
      <div className="min-w-0 space-y-4">
        <div className="rounded-2xl border border-ink/10 bg-white/70 p-3 md:p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold">
              <Layers size={14} /> {dict.custom.template}
              {spec ? <span className="font-normal text-muted" dir="ltr">· {spec.finishedWidthMm} × {spec.finishedHeightMm} mm</span> : null}
            </p>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setGuides((g) => !g)} className={`inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium ${guides ? "border-ink bg-ink text-white" : "border-ink/20"}`}>
                {guides ? <Eye size={13} /> : <EyeOff size={13} />} {dict.custom.template}
              </button>
            </div>
          </div>

          {spec ? (
            <div className="relative overflow-hidden rounded-xl border border-ink/10">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${W} ${H}`}
                className="block w-full touch-none select-none"
                style={{ backgroundColor: bg }}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerLeave={endDrag}
                role="application"
                aria-label={dict.custom.preview}
              >
                {layers.map((l) => {
                  const isSel = l.id === selectedId;
                  if (l.type === "image") {
                    const h = l.widthMm / l.aspect;
                    return (
                      <g key={l.id} transform={`translate(${l.x} ${l.y}) rotate(${l.rotation})`} onPointerDown={(e) => startDrag(e, l)} className="cursor-move">
                        {l.renderable ? (
                          <image href={l.src} x={-l.widthMm / 2} y={-h / 2} width={l.widthMm} height={h} preserveAspectRatio="xMidYMid slice" />
                        ) : (
                          <g style={{ pointerEvents: "none" }}>
                            <rect x={-l.widthMm / 2} y={-h / 2} width={l.widthMm} height={h} fill="#DDD" stroke="#999" strokeWidth={0.4} />
                            <text textAnchor="middle" dominantBaseline="central" fontSize={Math.max(5, H * 0.04)} fill="#555">{l.name}</text>
                          </g>
                        )}
                        {isSel ? <rect x={-l.widthMm / 2} y={-h / 2} width={l.widthMm} height={h} fill="none" stroke="#C6F135" strokeWidth={0.6} strokeDasharray="3 2" vectorEffect="non-scaling-stroke" style={{ pointerEvents: "none" }} /> : null}
                      </g>
                    );
                  }
                  return (
                    <g key={l.id} transform={`translate(${l.x} ${l.y}) rotate(${l.rotation})`} onPointerDown={(e) => startDrag(e, l)} className="cursor-move">
                      <text textAnchor="middle" dominantBaseline="central" fontSize={l.fontSizeMm} fill={l.color} style={{ fontFamily: "var(--font-arabic), var(--font-latin)" }}>
                        {l.text}
                      </text>
                      {isSel ? <rect x={-l.text.length * l.fontSizeMm * 0.3} y={-l.fontSizeMm * 0.7} width={l.text.length * l.fontSizeMm * 0.6} height={l.fontSizeMm * 1.4} fill="none" stroke="#C6F135" strokeWidth={0.6} strokeDasharray="3 2" vectorEffect="non-scaling-stroke" style={{ pointerEvents: "none" }} /> : null}
                    </g>
                  );
                })}

                {guides && spec ? (
                  <g pointerEvents="none">
                    <rect x={0} y={0} width={W} height={H} fill="none" stroke="#C6F135" strokeWidth={0.4} strokeDasharray="6 3" opacity={0.8} />
                    <rect x={spec.bleedMm} y={spec.bleedMm} width={spec.finishedWidthMm} height={spec.finishedHeightMm} fill="none" stroke="#FFFFFF" strokeWidth={0.45} opacity={0.9} />
                    <rect
                      x={spec.bleedMm + spec.safeMarginMm}
                      y={spec.bleedMm + spec.safeMarginMm}
                      width={Math.max(0, spec.finishedWidthMm - spec.safeMarginMm * 2)}
                      height={Math.max(0, spec.finishedHeightMm - spec.safeMarginMm * 2)}
                      fill="none"
                      stroke="#D98E55"
                      strokeWidth={0.4}
                      strokeDasharray="3 2"
                      opacity={0.9}
                    />
                  </g>
                ) : null}
              </svg>
              {layers.length === 0 ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center">
                  <ImageIcon size={26} className="text-white/30" />
                  <p className="text-[11.5px] text-white/40">{dict.custom.upload}</p>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid aspect-[3/2] place-items-center rounded-xl border border-dashed border-ink/20 bg-paper-2/50 text-center">
              <p className="max-w-xs px-4 text-[12px] text-muted">{dict.custom.noModel}</p>
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted">
            <span dir="ltr">{spec ? `${dict.product.finishedSize}: ${spec.finishedWidthMm} × ${spec.finishedHeightMm} mm · ${spec.dpi} DPI` : ""}</span>
            <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-4 bg-white ring-1 ring-ink/20" /> {dict.product.specsDimension} <span className="ms-2 inline-block h-0.5 w-4 border-t border-dashed border-clay" /> {dict.product.specsSafe}</span>
          </div>
        </div>

        {validation ? (
          <div className={`rounded-2xl border p-4 ${validation.ok ? "border-success/30 bg-success/5" : validation.errors.length ? "border-danger/30 bg-danger/5" : "border-warning/30 bg-warning/5"}`}>
            <p className={`flex items-center gap-1.5 text-[12.5px] font-semibold ${validation.ok ? "text-success" : validation.errors.length ? "text-danger" : "text-warning"}`}>
              {validation.ok ? <CircleCheck size={15} /> : <AlertTriangle size={15} />}
              {validation.ok ? dict.custom.validTitle : validation.errors.length ? dict.custom.errorTitle : dict.custom.warningTitle}
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-1 text-[11px] text-muted">
              <span>{dict.product.requiredRes}: <b dir="ltr">{spec?.requiredPxWidth} × {spec?.requiredPxHeight} px</b></span>
              <span>{dict.product.specsDpi}: <b>{validation.effectiveDpi ?? "?"} DPI</b></span>
              <span>{dict.product.artworkSize}: <b dir="ltr">{validation.printWidthMm ?? "?"} × {validation.printHeightMm ?? "?"} mm</b></span>
              <span>{dict.product.specsTolerance}: <b>± {spec?.toleranceMm} mm</b></span>
            </div>
            {checkMessages.length > 0 ? (
              <ul className="mt-2 list-inside list-disc space-y-0.5 text-[11px] text-muted">
                {checkMessages.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            ) : null}
          </div>
        ) : null}

        {selected ? (
          <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold">{selected.type === "image" ? dict.custom.uploadLayer : dict.custom.textLayer}</p>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => reorder(-1)} aria-label="down" className="grid size-7 place-items-center rounded-full border border-ink/15 hover:border-ink"><Layers size={12} /></button>
                <button type="button" onClick={() => reorder(1)} aria-label="up" className="grid size-7 place-items-center rounded-full border border-ink/15 hover:border-ink"><Layers size={12} /></button>
                <button type="button" onClick={removeSelected} aria-label={dict.common.remove} className="grid size-7 place-items-center rounded-full border border-ink/15 text-danger hover:border-danger"><Trash size={12} /></button>
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-[11px] font-medium">
                {dict.custom.scale}
                <input
                  type="range"
                  min={selected.type === "image" ? 10 : 3}
                  max={selected.type === "image" ? 180 : 30}
                  value={selected.type === "image" ? Math.round(selected.widthMm) : Math.round(selected.fontSizeMm)}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    updateLayer(selected.id, selected.type === "image" ? { widthMm: v } : { fontSizeMm: v });
                  }}
                  className="mt-1 w-full accent-[#101418]"
                />
              </label>
              <label className="text-[11px] font-medium">
                {dict.custom.rotate} ({selected.rotation}°)
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={selected.rotation}
                  onChange={(e) => updateLayer(selected.id, { rotation: Number(e.target.value) })}
                  className="mt-1 w-full accent-[#101418]"
                />
              </label>
              {selected.type === "text" ? (
                <>
                  <label className="text-[11px] font-medium">
                    {dict.custom.text}
                    <input value={selected.text} onChange={(e) => updateLayer(selected.id, { text: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-ink/15 px-2 text-[12px]" />
                  </label>
                  <label className="flex items-center gap-2 text-[11px] font-medium">
                    {dict.custom.textColor}
                    <input type="color" value={selected.color} onChange={(e) => updateLayer(selected.id, { color: e.target.value })} className="h-8 w-14 rounded border border-ink/15" />
                  </label>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <aside className="space-y-3">
        <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
          <label htmlFor="ce-model" className="text-[12px] font-semibold">{dict.custom.chooseModel}</label>
          <select id="ce-model" value={modelId} onChange={(e) => setModelId(e.target.value ? Number(e.target.value) : "")} className="mt-1.5 h-10 w-full rounded-xl border border-ink/15 bg-white px-2.5 text-[12.5px]">
            {models.map((m) => <option key={m.id} value={m.id}>{m.brand} · {m.name}</option>)}
          </select>
          {availableCoverages.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {availableCoverages.map((c) => (
                <button key={c.coverage} type="button" onClick={() => setCoverage(c.coverage)} aria-pressed={activeCoverage === c.coverage} className={`rounded-full border px-3 py-1 text-[11px] font-medium ${activeCoverage === c.coverage ? "border-ink bg-ink text-white" : "border-ink/15"}`}>
                  {covLabel(c.coverage)}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-warning">{dict.custom.noModel}</p>
          )}
          {model?.template ? (
            <p className="mt-2 flex items-center gap-1 text-[10.5px] text-muted">
              <Info size={11} /> {dict.product.templateVersion} v{model.template.version} · {model.template.status === "verified" ? dict.product.verified : dict.product.provisional}
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold"><Upload size={14} /> {dict.custom.upload}</p>
          <label className={`mt-2 flex h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-ink/25 text-[11px] text-muted hover:border-ink/50 ${uploading ? "opacity-60" : ""}`}>
            <ImageIcon size={20} />
            <span>{uploading ? dict.common.loading : dict.custom.uploadHint}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,application/pdf,image/tiff"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadFile(f);
                e.target.value = "";
              }}
            />
          </label>
          {uploadError ? <p className="mt-1.5 text-[11px] text-danger">{uploadError}</p> : null}

          <div className="mt-3 flex gap-1.5">
            <input value={textInput} onChange={(e) => setTextInput(e.target.value)} placeholder={dict.custom.textPlaceholder} maxLength={60} className="h-9 min-w-0 flex-1 rounded-lg border border-ink/15 px-2.5 text-[12px]" />
            <button type="button" onClick={addText} disabled={!textInput.trim()} className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink text-white disabled:opacity-40" aria-label={dict.custom.text}>
              <Plus size={15} />
            </button>
          </div>
          <label className="mt-2 flex items-center gap-2 text-[11px] text-muted">
            {dict.custom.background}
            <input type="color" value={bg} onChange={(e) => { pushHistory(); setBg(e.target.value); }} className="h-7 w-10 rounded border border-ink/15" />
          </label>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
          <p className="text-[12px] font-semibold">{dict.product.material}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {materials.map((m) => (
              <button key={m.id} type="button" onClick={() => setMaterialId(m.id)} aria-pressed={material?.id === m.id} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${material?.id === m.id ? "border-ink bg-ink text-white" : "border-ink/15"}`}>
                {m.name}{m.delta > 0 ? ` +${formatDZD(m.delta, locale)}` : ""}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-3">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted">{dict.common.total}</p>
              <p className="text-lg font-bold">{formatDZD(unitPrice, locale)}</p>
            </div>
            <button type="button" onClick={addToCart} className="h-10 rounded-full bg-lime px-4 text-[12px] font-bold text-ink">
              {dict.common.addToCart}
            </button>
          </div>
          {addError ? <p className="mt-1.5 text-[11px] text-danger">{addError}</p> : null}
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-1">
              <button type="button" onClick={undo} disabled={history.length === 0} aria-label={dict.custom.undo} className="grid size-8 place-items-center rounded-full border border-ink/15 disabled:opacity-30"><Undo size={14} /></button>
              <button type="button" onClick={redo} disabled={future.length === 0} aria-label={dict.custom.redo} className="grid size-8 place-items-center rounded-full border border-ink/15 disabled:opacity-30"><Redo size={14} /></button>
              <button type="button" onClick={reset} disabled={layers.length === 0} aria-label={dict.custom.reset} className="grid size-8 place-items-center rounded-full border border-ink/15 disabled:opacity-30"><Rotate size={14} /></button>
            </div>
            <div className="flex gap-1">
              <button type="button" onClick={exportSvg} disabled={layers.length === 0} className="inline-flex h-8 items-center gap-1 rounded-full border border-ink/15 px-2.5 text-[10.5px] font-medium disabled:opacity-30">
                SVG <Download size={11} />
              </button>
              <button type="button" onClick={exportPng} disabled={layers.length === 0} className="inline-flex h-8 items-center gap-1 rounded-full border border-ink/15 px-2.5 text-[10.5px] font-medium disabled:opacity-30">
                PNG <Download size={11} />
              </button>
            </div>
          </div>
          <div className="mt-3 flex gap-1.5">
            <input value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder={dict.custom.draftName} maxLength={40} className="h-9 min-w-0 flex-1 rounded-lg border border-ink/15 px-2.5 text-[12px]" />
            <button type="button" onClick={saveDraft} disabled={layers.length === 0} className="h-9 shrink-0 rounded-full bg-ink px-3 text-[11px] font-semibold text-white disabled:opacity-40">
              {dict.custom.saveDraft}
            </button>
          </div>
          {drafts.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {drafts.slice(0, 4).map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-1 rounded-lg bg-paper-2/60 px-2 py-1.5 text-[11px]">
                  <button type="button" onClick={() => loadDraft(d)} className="min-w-0 flex-1 truncate text-start font-medium hover:underline">{d.name}</button>
                  <button type="button" onClick={() => deleteDraft(d.id)} aria-label={dict.common.remove} className="text-muted hover:text-danger"><Trash size={11} /></button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <p className="flex items-start gap-1.5 px-1 text-[10.5px] leading-relaxed text-muted">
          <Check size={12} className="mt-0.5 shrink-0" />
          {dict.custom.disclaimer}
        </p>
      </aside>
    </div>
  );
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
