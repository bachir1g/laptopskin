"use client";

import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import { Upload, CircleCheck } from "@/components/ui/icons";

export function PaymentReceiptForm({
  reference,
  access,
  dict,
}: {
  reference: string;
  access: string;
  dict: Dictionary;
}) {
  const [txRef, setTxRef] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (txRef.trim().length < 4) return;
    setState("loading");
    try {
      const fd = new FormData();
      fd.set("access", access);
      fd.set("transactionRef", txRef.trim());
      if (file) fd.set("receipt", file);
      const res = await fetch(`/api/orders/${encodeURIComponent(reference)}/payment`, { method: "POST", body: fd });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-success/8 px-3 py-2.5 text-[12.5px] font-medium text-success">
        <CircleCheck size={16} />
        {dict.paymentStatuses.awaiting_verification}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3 rounded-xl border border-ink/10 bg-white p-3.5">
      <p className="text-[12.5px] font-semibold">{dict.order.paymentMethod}</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <input
          value={txRef}
          onChange={(e) => setTxRef(e.target.value)}
          placeholder="N° transaction"
          aria-label="Transaction reference"
          maxLength={60}
          className="h-10 rounded-lg border border-ink/15 px-3 text-[12.5px]"
        />
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-ink/25 px-3 text-[11.5px] text-muted hover:border-ink/50">
          <Upload size={14} />
          <span className="truncate">{file ? file.name : dict.order.items}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,application/pdf"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>
      {state === "error" ? <p className="mt-2 text-[11px] text-danger">{dict.errors.generic}</p> : null}
      <button
        type="submit"
        disabled={state === "loading" || txRef.trim().length < 4}
        className="mt-2 h-9 rounded-full bg-ink px-4 text-[12px] font-semibold text-white disabled:opacity-40"
      >
        {dict.common.send}
      </button>
    </form>
  );
}
