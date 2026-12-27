import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { all, get } from "@/lib/db";
import { formatDZD, formatDate } from "@/lib/money";
import { displayPhone } from "@/lib/phone";
import { ORDER_STATUS_TONE } from "@/lib/status";
import { COVERAGE_LABELS, type PrintSpec } from "@/lib/print";
import { fr } from "@/lib/i18n/fr";
import { Badge } from "@/components/ui/badge";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { ChevronLeft, Package, Printer, Wallet } from "@/components/ui/icons";
import {
  saveOrderNoteAction,
  saveOrderTrackingAction,
  setOrderPaymentStatusAction,
  updateOrderStatusAction,
  updatePrintJobAction,
  verifyPaymentAction,
} from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

const STATUSES = [
  "received",
  "awaiting_confirmation",
  "confirmed",
  "compatibility_check",
  "artwork_prep",
  "production",
  "quality_control",
  "ready_to_ship",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const JOB_STATUSES = ["queued", "preflight", "printing", "cutting", "qc", "done", "failed"] as const;

export default async function AdminOrderDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { saved, error } = await searchParams;
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) notFound();

  const order = await get<{
    id: number;
    reference: string;
    access_token: string;
    status: string;
    payment_method: string;
    payment_status: string;
    customer_name: string;
    phone: string;
    phone2: string | null;
    email: string | null;
    wilaya_code: number;
    wilaya: string | null;
    commune: string;
    address: string;
    delivery_method: string;
    delivery_note: string | null;
    subtotal: number;
    discount: number;
    delivery_fee: number;
    total: number;
    promo_code: string | null;
    tracking_number: string | null;
    shipping_provider: string | null;
    admin_note: string | null;
    created_at: string;
  }>(
    `SELECT o.*, w.name_fr AS wilaya FROM orders o LEFT JOIN wilayas w ON w.code = o.wilaya_code WHERE o.id = ?`,
    orderId,
  );
  if (!order) notFound();

  const items = await all<{
    id: number;
    design_title: string;
    design_svg: string | null;
    model_label: string;
    coverage: string;
    material_name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
    custom_text: string | null;
    artwork_path: string | null;
    print_spec: string | null;
    template_id: number | null;
  }>("SELECT * FROM order_items WHERE order_id = ? ORDER BY id", orderId);

  const events = await all<{ id: number; status: string; note: string | null; actor: string | null; created_at: string }>(
    "SELECT * FROM order_events WHERE order_id = ? ORDER BY id",
    orderId,
  );

  const payments = await all<{
    id: number;
    method: string;
    amount: number;
    status: string;
    reference: string | null;
    receipt_path: string | null;
    note: string | null;
    verified_by: string | null;
    verified_at: string | null;
    created_at: string;
  }>("SELECT * FROM payments WHERE order_id = ? ORDER BY id", orderId);

  const jobs = await all<{ id: number; status: string; qc_status: string | null; qc_note: string | null; design_title: string; coverage: string }>(
    `SELECT pj.id, pj.status, pj.qc_status, pj.qc_note, oi.design_title, oi.coverage
     FROM print_jobs pj JOIN order_items oi ON oi.id = pj.order_item_id WHERE oi.order_id = ? ORDER BY pj.id`,
    orderId,
  );

  const input = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-[12px]";

  return (
    <div>
      <AdminHeader
        title={`Commande ${order.reference}`}
        subtitle={`${formatDate(order.created_at, "fr")} · ${order.customer_name}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={ORDER_STATUS_TONE[order.status] ?? "neutral"}>{fr.statuses[order.status as keyof typeof fr.statuses] ?? order.status}</Badge>
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted hover:text-ink">
              <ChevronLeft size={13} /> Commandes
            </Link>
          </div>
        }
      />
      <Flash saved={!!saved} error={error ? "Action impossible." : undefined} />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Card title="Client et livraison">
            <div className="grid gap-3 text-[12px] sm:grid-cols-2">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted">Client</p>
                <p className="font-semibold">{order.customer_name}</p>
                <p dir="ltr" className="text-muted">{displayPhone(order.phone)}</p>
                {order.phone2 ? <p dir="ltr" className="text-muted">{displayPhone(order.phone2)}</p> : null}
                {order.email ? <p dir="ltr" className="text-muted">{order.email}</p> : null}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted">Adresse</p>
                <p>{order.address}</p>
                <p className="text-muted">{order.commune} · {String(order.wilaya_code).padStart(2, "0")} {order.wilaya}</p>
                <p className="text-muted">{order.delivery_method === "home" ? fr.checkout.home : fr.checkout.office}</p>
                {order.delivery_note ? <p className="mt-1 rounded bg-paper-2 px-2 py-1 text-[11px]">Note: {order.delivery_note}</p> : null}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 border-t border-ink/8 pt-3 text-[11.5px]">
              <div><p className="text-muted">Sous-total</p><p className="font-medium">{formatDZD(order.subtotal, "fr")}</p></div>
              <div><p className="text-muted">Remise</p><p className="font-medium">{formatDZD(order.discount, "fr")}</p></div>
              <div><p className="text-muted">Livraison</p><p className="font-medium">{formatDZD(order.delivery_fee, "fr")}</p></div>
              <div><p className="text-muted">Total</p><p className="font-bold">{formatDZD(order.total, "fr")}</p></div>
            </div>
          </Card>

          <Card title={`Articles (${items.length})`}>
            <ul className="space-y-3">
              {items.map((item) => {
                const spec = item.print_spec ? (JSON.parse(item.print_spec) as PrintSpec) : null;
                return (
                  <li key={item.id} className="rounded-xl border border-ink/10 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold">{item.design_title} × {item.quantity}</p>
                        <p className="text-[11px] text-muted">{item.model_label}</p>
                        <p className="text-[11px] text-muted">
                          {COVERAGE_LABELS[item.coverage]?.fr ?? item.coverage} · {item.material_name}
                          {item.custom_text ? ` · “${item.custom_text}”` : ""}
                        </p>
                      </div>
                      <p className="text-[12.5px] font-semibold">{formatDZD(item.line_total, "fr")}</p>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10.5px]">
                      {item.artwork_path ? (
                        <a href={`/api/files/${item.artwork_path}`} target="_blank" rel="noreferrer" className="rounded-full bg-paper-2 px-2 py-0.5 font-medium hover:bg-paper-3">
                          Fichier client
                        </a>
                      ) : (
                        <span className="rounded-full bg-paper-2 px-2 py-0.5 text-muted">Design catalogue</span>
                      )}
                      {item.template_id ? <span className="rounded-full bg-paper-2 px-2 py-0.5 text-muted">Gabarit #{item.template_id}</span> : <span className="rounded-full bg-danger/10 px-2 py-0.5 font-medium text-danger">Gabarit manquant</span>}
                      {spec ? (
                        <details className="inline">
                          <summary className="cursor-pointer rounded-full bg-paper-2 px-2 py-0.5 text-muted">Spec impression</summary>
                          <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-0.5 rounded-lg bg-paper-2/70 p-2 text-[10.5px] text-ink-3" dir="ltr">
                            <span>Fini: {spec.finishedWidthMm} × {spec.finishedHeightMm} mm</span>
                            <span>Artwork: {spec.artworkWidthMm} × {spec.artworkHeightMm} mm</span>
                            <span>Bleed: {spec.bleedMm} mm</span>
                            <span>Safe: {spec.safeMarginMm} mm</span>
                            <span>Tolérance: ±{spec.toleranceMm} mm</span>
                            <span>Min: {spec.requiredPxWidth} × {spec.requiredPxHeight} px @ {spec.dpi} DPI</span>
                            <span>Template: v{spec.templateVersion}</span>
                            <span>Statut: {spec.verificationStatus}</span>
                          </div>
                        </details>
                      ) : (
                        <span className="rounded-full bg-danger/10 px-2 py-0.5 font-medium text-danger">Spec manquante</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card title="Production" actions={<Printer size={14} className="text-muted" />}>
            {jobs.length === 0 ? (
              <p className="text-[12px] text-muted">Aucun travail d&apos;impression.</p>
            ) : (
              <ul className="space-y-2">
                {jobs.map((job) => (
                  <li key={job.id} className="rounded-xl border border-ink/10 p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11.5px] font-medium">{job.design_title} <span className="text-muted">· {COVERAGE_LABELS[job.coverage]?.fr ?? job.coverage}</span></p>
                      <span className="rounded-full bg-ink px-2 py-0.5 text-[9px] font-semibold uppercase text-white">{job.status}</span>
                    </div>
                    <form action={updatePrintJobAction} className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <input type="hidden" name="jobId" value={job.id} />
                      <select name="status" defaultValue={job.status} className="h-8 rounded-lg border border-ink/15 bg-white px-2 text-[11px]">
                        {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <input name="qcStatus" defaultValue={job.qc_status ?? ""} placeholder="QC" className="h-8 w-20 rounded-lg border border-ink/15 px-2 text-[11px]" />
                      <input name="qcNote" defaultValue={job.qc_note ?? ""} placeholder="Note QC" className="h-8 min-w-0 flex-1 rounded-lg border border-ink/15 px-2 text-[11px]" />
                      <button type="submit" className="h-8 rounded-full bg-ink px-3 text-[10.5px] font-semibold text-white">OK</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Historique">
            <ol className="space-y-2">
              {events.map((e) => (
                <li key={e.id} className="flex items-start gap-2 text-[11.5px]">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-ink/40" />
                  <span>
                    <span className="font-medium">{fr.statuses[e.status as keyof typeof fr.statuses] ?? e.status}</span>
                    {e.note ? <span className="text-muted"> · {e.note}</span> : null}
                    <span className="block text-[10px] text-muted">{formatDate(e.created_at, "fr")} · {e.actor ?? "system"}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Mettre à jour le statut">
            <form action={updateOrderStatusAction} className="space-y-2">
              <input type="hidden" name="orderId" value={order.id} />
              <select name="status" defaultValue={order.status} className={input}>
                {STATUSES.map((s) => <option key={s} value={s}>{fr.statuses[s]}</option>)}
              </select>
              <input name="note" placeholder="Note (optionnel)" className={input} />
              <button type="submit" className="h-9 w-full rounded-full bg-ink text-[12px] font-semibold text-white">Mettre à jour</button>
            </form>
          </Card>

          <Card title="Paiement" actions={<Wallet size={14} className="text-muted" />}>
            <p className="text-[12px]">
              {fr.paymentMethods[order.payment_method as keyof typeof fr.paymentMethods] ?? order.payment_method} ·{" "}
              <b>{fr.paymentStatuses[order.payment_status as keyof typeof fr.paymentStatuses] ?? order.payment_status}</b>
            </p>
            <ul className="mt-2 space-y-2">
              {payments.map((p) => (
                <li key={p.id} className="rounded-xl border border-ink/10 p-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{p.method} · {formatDZD(p.amount, "fr")}</span>
                    <span className="rounded-full bg-paper-2 px-2 py-0.5 font-semibold">{p.status}</span>
                  </div>
                  {p.reference ? <p className="mt-0.5 text-muted">Réf: <span dir="ltr">{p.reference}</span></p> : null}
                  {p.receipt_path ? (
                    <a href={`/api/private-files/${p.receipt_path}`} target="_blank" rel="noreferrer" className="mt-0.5 inline-block font-medium text-ink underline underline-offset-2">
                      Voir le reçu
                    </a>
                  ) : null}
                  {p.status === "awaiting_verification" ? (
                    <form action={verifyPaymentAction} className="mt-1.5 flex gap-1.5">
                      <input type="hidden" name="paymentId" value={p.id} />
                      <button name="decision" value="paid" className="h-7 rounded-full bg-success px-3 text-[10.5px] font-semibold text-white">Valider</button>
                      <button name="decision" value="rejected" className="h-7 rounded-full border border-danger px-3 text-[10.5px] font-semibold text-danger">Rejeter</button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
            <form action={setOrderPaymentStatusAction} className="mt-2 flex gap-1.5">
              <input type="hidden" name="orderId" value={order.id} />
              <select name="paymentStatus" defaultValue={order.payment_status} className="h-8 flex-1 rounded-lg border border-ink/15 bg-white px-2 text-[11px]">
                {Object.entries(fr.paymentStatuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button type="submit" className="h-8 rounded-full border border-ink/20 px-3 text-[10.5px] font-semibold">Appliquer</button>
            </form>
          </Card>

          <Card title="Expédition">
            <form action={saveOrderTrackingAction} className="space-y-2">
              <input type="hidden" name="orderId" value={order.id} />
              <input name="shippingProvider" defaultValue={order.shipping_provider ?? ""} placeholder="Transporteur" className={input} />
              <input name="trackingNumber" defaultValue={order.tracking_number ?? ""} placeholder="Numéro de suivi" className={input} />
              <button type="submit" className="h-9 w-full rounded-full border border-ink/20 text-[12px] font-semibold">Enregistrer</button>
            </form>
          </Card>

          <Card title="Message au client">
            <form action={saveOrderNoteAction} className="space-y-2">
              <input type="hidden" name="orderId" value={order.id} />
              <textarea name="adminNote" defaultValue={order.admin_note ?? ""} rows={3} placeholder="Visible sur la page de suivi du client" className="w-full rounded-lg border border-ink/15 bg-white p-2 text-[12px]" />
              <button type="submit" className="h-9 w-full rounded-full border border-ink/20 text-[12px] font-semibold">Enregistrer</button>
            </form>
            <p className="mt-2 flex items-center gap-1 text-[10px] text-muted"><Package size={11} /> Ce message est affiché au client sur sa page commande.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
