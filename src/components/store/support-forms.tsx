"use client";

import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { CircleCheck, ImageIcon, Upload } from "@/components/ui/icons";

type Uploaded = { path: string; name: string } | null;

export function SupportForms({
  locale,
  dict,
  brands,
  initial,
}: {
  locale: Locale;
  dict: Dictionary;
  brands: { slug: string; name: string }[];
  initial: { type?: string; brand?: string; model?: string };
}) {
  const [support, setSupport] = useState({ name: "", phone: "", brand: initial.brand ?? "", model: initial.model ?? "", orderReference: "", message: "" });
  const [supportFile, setSupportFile] = useState<Uploaded>(null);
  const [supportState, setSupportState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [supportError, setSupportError] = useState("");

  const [request, setRequest] = useState({ brand: initial.brand ?? "", model: initial.model ?? "", productNumber: "", phone: "", email: "", message: "" });
  const [requestFile, setRequestFile] = useState<Uploaded>(null);
  const [requestState, setRequestState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [requestError, setRequestError] = useState("");

  async function upload(file: File): Promise<Uploaded> {
    const fd = new FormData();
    fd.set("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const data = (await res.json()) as { ok?: boolean; path?: string; error?: string };
    if (!res.ok || !data.ok || !data.path) {
      throw new Error(data.error === "file_too_large" ? dict.custom.fileTooLarge : dict.custom.fileType);
    }
    return { path: data.path, name: file.name };
  }

  async function submitSupport(e: React.FormEvent) {
    e.preventDefault();
    setSupportState("loading");
    setSupportError("");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...support, imagePath: supportFile?.path }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setSupportError(data.error === "invalid_phone" ? dict.checkout.invalidPhone : dict.errors.generic);
        setSupportState("error");
        return;
      }
      setSupportState("done");
    } catch {
      setSupportState("error");
      setSupportError(dict.errors.generic);
    }
  }

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault();
    setRequestState("loading");
    setRequestError("");
    try {
      const res = await fetch("/api/model-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...request, photoPath: requestFile?.path }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setRequestError(data.error === "invalid_phone" ? dict.checkout.invalidPhone : dict.errors.generic);
        setRequestState("error");
        return;
      }
      setRequestState("done");
    } catch {
      setRequestState("error");
      setRequestError(dict.errors.generic);
    }
  }

  const input = "h-10 w-full rounded-xl border border-ink/15 bg-white px-3 text-[12.5px]";

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form onSubmit={submitSupport} className="rounded-2xl border border-ink/10 bg-white/60 p-4 md:p-5">
        <h2 className="text-[15px] font-semibold">{dict.support.title}</h2>
        {supportState === "done" ? (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-success/8 px-3 py-3 text-[12.5px] font-medium text-success">
            <CircleCheck size={16} /> {dict.support.sent}
          </p>
        ) : (
          <>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <input required placeholder={dict.support.name} value={support.name} onChange={(e) => setSupport({ ...support, name: e.target.value })} className={input} aria-label={dict.support.name} />
              <input required type="tel" dir="ltr" placeholder={dict.support.phone} value={support.phone} onChange={(e) => setSupport({ ...support, phone: e.target.value })} className={input} aria-label={dict.support.phone} />
              <select value={support.brand} onChange={(e) => setSupport({ ...support, brand: e.target.value })} className={input} aria-label={dict.support.brand}>
                <option value="">{dict.support.brand}</option>
                {brands.map((b) => <option key={b.slug} value={b.name}>{b.name}</option>)}
              </select>
              <input placeholder={dict.support.model} value={support.model} onChange={(e) => setSupport({ ...support, model: e.target.value })} className={input} aria-label={dict.support.model} />
              <input placeholder={dict.support.orderRef} value={support.orderReference} onChange={(e) => setSupport({ ...support, orderReference: e.target.value })} className={`${input} sm:col-span-2`} aria-label={dict.support.orderRef} />
              <textarea required rows={3} placeholder={dict.support.message} value={support.message} onChange={(e) => setSupport({ ...support, message: e.target.value })} className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-[12.5px] sm:col-span-2" aria-label={dict.support.message} />
            </div>
            <label className="mt-2 flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-ink/25 px-3 text-[11.5px] text-muted hover:border-ink/50">
              <Upload size={14} />
              <span className="truncate">{supportFile ? supportFile.name : dict.support.image}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,application/pdf"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    setSupportFile(await upload(f));
                  } catch (err) {
                    setSupportError(err instanceof Error ? err.message : dict.errors.generic);
                  }
                  e.target.value = "";
                }}
              />
            </label>
            {supportError ? <p className="mt-2 text-[11px] text-danger">{supportError}</p> : null}
            <button type="submit" disabled={supportState === "loading"} className="mt-3 h-10 rounded-full bg-ink px-5 text-[12.5px] font-semibold text-white disabled:opacity-50">
              {dict.support.send}
            </button>
          </>
        )}
        <p className="mt-2 text-[10.5px] text-muted">{dict.support.replyTime}</p>
      </form>

      <form onSubmit={submitRequest} className="rounded-2xl border border-ink/10 bg-white/60 p-4 md:p-5">
        <h2 className="text-[15px] font-semibold">{dict.support.modelRequestTitle}</h2>
        <p className="mt-0.5 text-[11.5px] text-muted">{dict.support.modelRequestText}</p>
        {requestState === "done" ? (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-success/8 px-3 py-3 text-[12.5px] font-medium text-success">
            <CircleCheck size={16} /> {dict.support.requestSent}
          </p>
        ) : (
          <>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <select value={request.brand} onChange={(e) => setRequest({ ...request, brand: e.target.value })} className={input} aria-label={dict.support.brand}>
                <option value="">{dict.support.brand}</option>
                {brands.map((b) => <option key={b.slug} value={b.name}>{b.name}</option>)}
              </select>
              <input placeholder={dict.support.model} value={request.model} onChange={(e) => setRequest({ ...request, model: e.target.value })} className={input} aria-label={dict.support.model} />
              <input placeholder={dict.support.productNumber} value={request.productNumber} onChange={(e) => setRequest({ ...request, productNumber: e.target.value })} className={input} aria-label={dict.support.productNumber} />
              <input required type="tel" dir="ltr" placeholder={dict.support.phone} value={request.phone} onChange={(e) => setRequest({ ...request, phone: e.target.value })} className={input} aria-label={dict.support.phone} />
              <input type="email" dir="ltr" placeholder={`${dict.account.email} (${dict.common.optional})`} value={request.email} onChange={(e) => setRequest({ ...request, email: e.target.value })} className={`${input} sm:col-span-2`} aria-label={dict.account.email} />
              <textarea rows={2} placeholder={dict.support.message} value={request.message} onChange={(e) => setRequest({ ...request, message: e.target.value })} className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-[12.5px] sm:col-span-2" aria-label={dict.support.message} />
            </div>
            <label className="mt-2 flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-ink/25 px-3 text-[11.5px] text-muted hover:border-ink/50">
              <ImageIcon size={14} />
              <span className="truncate">{requestFile ? requestFile.name : dict.support.photo}</span>
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    setRequestFile(await upload(f));
                  } catch (err) {
                    setRequestError(err instanceof Error ? err.message : dict.errors.generic);
                  }
                  e.target.value = "";
                }}
              />
            </label>
            {requestError ? <p className="mt-2 text-[11px] text-danger">{requestError}</p> : null}
            <button type="submit" disabled={requestState === "loading"} className="mt-3 h-10 rounded-full bg-lime px-5 text-[12.5px] font-semibold text-ink disabled:opacity-50">
              {dict.common.send}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
