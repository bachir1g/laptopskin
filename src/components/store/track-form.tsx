"use client";

import Link from "next/link";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatDZD, formatDate } from "@/lib/money";
import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_TONE } from "@/lib/status";
import { Package, Search } from "@/components/ui/icons";

type TrackedOrder = {
  reference: string;
  status: string;
  createdAt: string;
  wilaya: string | null;
  wilayaCode: number;
  deliveryMethod: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  trackingNumber: string | null;
  items: { title: string; quantity: number; model: string }[];
  events: { status: string; note: string | null; createdAt: string }[];
};

export function TrackForm({ locale, dict, initialRef = "" }: { locale: Locale; dict: Dictionary; initialRef?: string }) {
  const [reference, setReference] = useState(initialRef);
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    setOrder(null);
    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, phone }),
      });
      if (!res.ok) {
        setState("error");
        return;
      }
      const data = (await res.json()) as { order: TrackedOrder };
      setOrder(data.order);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <div>
      <form onSubmit={submit} className="rounded-2xl border border-ink/10 bg-white/60 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="tr-ref" className="text-[12px] font-medium">{dict.track.reference}</label>
            <input
              id="tr-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value.toUpperCase())}
              placeholder="LM-260101-ABCD"
              required
              dir="ltr"
              className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="tr-phone" className="text-[12px] font-medium">{dict.track.phone}</label>
            <input
              id="tr-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              inputMode="tel"
              dir="ltr"
              placeholder="0551 23 45 67"
              required
              className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={state === "loading"}
          className="mt-3 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Search size={16} />
          {dict.track.cta}
        </button>
        {state === "error" ? <p className="mt-2 text-[12px] font-medium text-danger">{dict.track.notFound}</p> : null}
      </form>

      {order ? (
        <div className="mt-5 rounded-2xl border border-ink/10 bg-white/60 p-4 md:p-5" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted">{dict.track.reference}</p>
              <p className="text-lg font-bold" dir="ltr">{order.reference}</p>
            </div>
            <Badge tone={ORDER_STATUS_TONE[order.status] ?? "neutral"}>{dict.statuses[order.status as keyof typeof dict.statuses] ?? order.status}</Badge>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-4">
            <div><p className="text-muted">{dict.order.date}</p><p className="font-medium">{formatDate(order.createdAt, locale)}</p></div>
            <div><p className="text-muted">{dict.checkout.wilaya}</p><p className="font-medium">{String(order.wilayaCode).padStart(2, "0")} · {order.wilaya}</p></div>
            <div><p className="text-muted">{dict.common.total}</p><p className="font-medium">{formatDZD(order.total, locale)}</p></div>
            <div><p className="text-muted">{dict.order.paymentStatus}</p><p className="font-medium">{dict.paymentStatuses[order.paymentStatus as keyof typeof dict.paymentStatuses] ?? order.paymentStatus}</p></div>
          </div>
          {order.trackingNumber ? (
            <p className="mt-2 text-[12px]"><span className="text-muted">{dict.order.trackingNumber}:</span> <b dir="ltr">{order.trackingNumber}</b></p>
          ) : null}
          <ul className="mt-3 space-y-1 border-t border-ink/10 pt-3 text-[12px]">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex items-center gap-1.5"><Package size={13} className="text-muted" /> {i.title} × {i.quantity} <span className="text-muted">· {i.model}</span></li>
            ))}
          </ul>
          {order.events.length > 0 ? (
            <ol className="mt-3 space-y-2 border-t border-ink/10 pt-3">
              {order.events.map((e, idx) => (
                <li key={idx} className="flex items-start gap-2 text-[11.5px]">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-ink/40" />
                  <span>
                    <span className="font-medium">{dict.statuses[e.status as keyof typeof dict.statuses] ?? e.status}</span>
                    {e.note ? <span className="text-muted"> · {e.note}</span> : null}
                    <span className="block text-[10px] text-muted">{formatDate(e.createdAt, locale)}</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}

      <p className="mt-4 text-center text-[12px] text-muted">
        <Link href={`/${locale}/support`} className="underline underline-offset-4 hover:text-ink">{dict.track.supportCta}</Link>
      </p>
    </div>
  );
}
