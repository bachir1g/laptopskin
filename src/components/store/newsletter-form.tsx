"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n/config";

export function NewsletterForm({ locale, placeholder, cta, consent, done }: {
  locale: Locale;
  placeholder: string;
  cta: string;
  consent: string;
  done: string;
}) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || state === "loading") return;
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, locale }),
      });
      setState(res.ok ? "done" : "error");
      if (res.ok) setEmail("");
    } catch {
      setState("error");
    }
  }

  return (
    <form onSubmit={submit} className="max-w-sm">
      <div className="flex h-11 items-center gap-1 rounded-full border border-ink/15 bg-white p-1 focus-within:border-ink">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-full w-full bg-transparent px-3 text-sm outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className="h-full shrink-0 rounded-full bg-ink px-4 text-[12.5px] font-semibold text-white disabled:opacity-50"
        >
          {cta}
        </button>
      </div>
      {state === "done" ? (
        <p className="mt-2 text-xs font-medium text-success">{done}</p>
      ) : state === "error" ? (
        <p className="mt-2 text-xs text-danger">{locale === "ar" ? "حدث خطأ." : locale === "fr" ? "Une erreur est survenue." : "Something went wrong."}</p>
      ) : (
        <p className="mt-2 text-[11px] leading-relaxed text-muted">{consent}</p>
      )}
    </form>
  );
}
