"use client";

import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import { Star } from "@/components/ui/icons";

export function ReviewForm({ productId, dict }: { productId: number; dict: Dictionary }) {
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!author.trim() || state === "loading") return;
    setState("loading");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, author, rating, body }),
      });
      if (res.ok) {
        setState("done");
        setAuthor("");
        setBody("");
      } else {
        setState("error");
      }
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return <p className="rounded-2xl bg-success/8 px-4 py-3 text-[13px] font-medium text-success">{dict.product.reviewThanks}</p>;
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-ink/10 bg-white/70 p-4 md:p-5">
      <p className="text-[13.5px] font-semibold">{dict.product.reviewFormTitle}</p>
      <p className="mt-0.5 text-[11.5px] text-muted">{dict.product.reviewFormNote}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-[12px] font-medium">
          {dict.account.name}
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            required
            maxLength={60}
            className="mt-1 h-10 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm"
          />
        </label>
        <div className="text-[12px] font-medium">
          {dict.product.rating}
          <div className="mt-1 flex h-10 items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n}/5`} aria-pressed={rating === n} className="text-clay">
                <Star size={21} fill={n <= rating ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <label className="mt-3 block text-[12px] font-medium">
        {dict.product.reviewLabel}
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={600}
          rows={3}
          className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm"
        />
      </label>
      {state === "error" ? <p className="mt-2 text-[11.5px] text-danger">{dict.errors.generic}</p> : null}
      <button
        type="submit"
        disabled={state === "loading"}
        className="mt-3 h-10 rounded-full bg-ink px-5 text-[12.5px] font-semibold text-white disabled:opacity-50"
      >
        {dict.common.send}
      </button>
    </form>
  );
}
