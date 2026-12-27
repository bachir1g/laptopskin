import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { formatDZD, formatDate } from "@/lib/money";
import { fr } from "@/lib/i18n/fr";
import { ORDER_STEPS, ORDER_STATUS_TONE, PRINT_JOB_STATUSES } from "@/lib/status";
import { Badge } from "@/components/ui/badge";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import {
  updateOrderStatusAction,
  updatePrintJobAction,
  verifyPaymentAction,
} from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

const COLUMN_LIMIT = 6;

type OrderRow = {
  id: number;
  reference: string;
  customer_name: string;
  total: number;
  status: string;
  payment_status: string;
  payment_method: string;
  created_at: string;
  items: number;
};

export default async function AdminProcessingPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireAdmin();
  const { saved, error } = await searchParams;

  const orders = await all<OrderRow>(
    `SELECT o.id, o.reference, o.customer_name, o.total, o.status, o.payment_status, o.payment_method, o.created_at,
        (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS items
      FROM orders o
      WHERE o.status NOT IN ('delivered', 'cancelled')
      ORDER BY o.id ASC
      LIMIT 300`,
  );

  const awaiting = await all<{
    id: number;
    method: string;
    amount: number;
    reference: string | null;
    receipt_path: string | null;
    created_at: string;
    order_ref: string;
    order_id: number;
    customer: string;
  }>(
    `SELECT p.id, p.method, p.amount, p.reference, p.receipt_path, p.created_at,
        o.reference AS order_ref, o.id AS order_id, o.customer_name AS customer
      FROM payments p JOIN orders o ON o.id = p.order_id
      WHERE p.status = 'awaiting_verification'
      ORDER BY p.id ASC
      LIMIT 8`,
  );

  const jobs = await all<{
    id: number;
    status: string;
    qc_status: string | null;
    design_title: string;
    coverage: string;
    model_label: string;
    reference: string;
    order_id: number;
    created_at: string;
  }>(
    `SELECT pj.id, pj.status, pj.qc_status, oi.design_title, oi.coverage, oi.model_label,
        o.reference, o.id AS order_id, pj.created_at
      FROM print_jobs pj
      JOIN order_items oi ON oi.id = pj.order_item_id
      JOIN orders o ON o.id = oi.order_id
      WHERE pj.status NOT IN ('done', 'failed')
      ORDER BY CASE pj.status WHEN 'queued' THEN 0 WHEN 'preflight' THEN 1 WHEN 'printing' THEN 2 WHEN 'cutting' THEN 3 ELSE 4 END, pj.id ASC
      LIMIT 10`,
  );

  const byStatus = new Map<string, OrderRow[]>();
  for (const o of orders) {
    const list = byStatus.get(o.status) ?? [];
    list.push(o);
    byStatus.set(o.status, list);
  }

  const stepIndex = (s: string) => (ORDER_STEPS as readonly string[]).indexOf(s);
  const awaitingCount = orders.filter((o) => o.payment_status === "awaiting_verification").length;
  const toConfirm = orders.filter((o) => stepIndex(o.status) >= 0 && stepIndex(o.status) < 3).length;

  return (
    <div>
      <AdminHeader
        title="Traitement"
        subtitle={`${orders.length} commande(s) active(s) · ${awaitingCount} paiement(s) à vérifier · ${jobs.length} travail(aux) en cours`}
        actions={
          <Link
            href="/admin/orders"
            className="h-9 rounded-full border border-ink/15 px-4 text-[12px] font-medium hover:bg-ink/5"
          >
            Toutes les commandes
          </Link>
        }
      />
      <Flash saved={!!saved} notice={saved ? "Mise à jour effectuée." : undefined} error={error ? "Action impossible." : undefined} />

      <div className="mb-4 flex flex-wrap gap-1.5">
        <span className="rounded-full border border-ink/15 bg-white/70 px-3 py-1.5 text-[11.5px] font-medium">
          À confirmer · {toConfirm}
        </span>
        <span className="rounded-full border border-warning/30 bg-warning/8 px-3 py-1.5 text-[11.5px] font-medium text-warning">
          Paiements en attente · {awaitingCount}
        </span>
        <span className="rounded-full border border-ink/15 bg-white/70 px-3 py-1.5 text-[11.5px] font-medium">
          Production · {jobs.length}
        </span>
      </div>

      <div className="grid gap-4 2xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Card title="Pipeline des commandes" actions={<span className="text-[11px] text-muted">De gauche à droite</span>}>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {ORDER_STEPS.map((step, i) => {
                const list = byStatus.get(step) ?? [];
                const next = i < ORDER_STEPS.length - 1 ? ORDER_STEPS[i + 1] : null;
                return (
                  <div key={step} className="flex w-56 shrink-0 flex-col rounded-xl border border-ink/10 bg-paper-2/40">
                    <div className="flex items-center justify-between gap-2 border-b border-ink/8 px-3 py-2">
                      <span className="text-[11px] font-semibold leading-tight">
                        {fr.statuses[step as keyof typeof fr.statuses] ?? step}
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          list.length > 0 ? "bg-ink text-white" : "bg-ink/8 text-muted"
                        }`}
                      >
                        {list.length}
                      </span>
                    </div>

                    <ul className="flex-1 space-y-1.5 p-1.5">
                      {list.length === 0 ? (
                        <li className="px-1.5 py-4 text-center text-[10.5px] text-muted">Vide</li>
                      ) : (
                        list.slice(0, COLUMN_LIMIT).map((o) => (
                          <li key={o.id} className="rounded-lg border border-ink/10 bg-white p-2">
                            <div className="flex items-start justify-between gap-1">
                              <Link href={`/admin/orders/${o.id}`} className="text-[11.5px] font-semibold hover:underline">
                                {o.reference}
                              </Link>
                              <Badge tone={ORDER_STATUS_TONE[o.status] ?? "neutral"}>
                                {o.payment_status === "paid" ? "✓" : o.payment_status === "awaiting_verification" ? "⏳" : "—"}
                              </Badge>
                            </div>
                            <p className="truncate text-[10.5px] text-muted">{o.customer_name}</p>
                            <p className="text-[10.5px] font-medium">{formatDZD(o.total, "fr")}</p>
                            <p className="text-[9.5px] text-muted">
                              {o.items} art. · {formatDate(o.created_at, "fr")}
                            </p>
                            <div className="mt-1.5 flex items-center gap-1">
                              {next ? (
                                <form action={updateOrderStatusAction}>
                                  <input type="hidden" name="orderId" value={o.id} />
                                  <input type="hidden" name="status" value={next} />
                                  <input type="hidden" name="back" value="processing" />
                                  <button
                                    type="submit"
                                    className="rounded-full bg-lime px-2.5 py-1 text-[10px] font-bold text-ink"
                                    title={`Passer à : ${fr.statuses[next as keyof typeof fr.statuses] ?? next}`}
                                  >
                                    → {fr.statuses[next as keyof typeof fr.statuses] ?? next}
                                  </button>
                                </form>
                              ) : (
                                <span className="rounded-full bg-success/12 px-2.5 py-1 text-[10px] font-semibold text-success">
                                  Terminé
                                </span>
                              )}
                            </div>
                          </li>
                        ))
                      )}
                      {list.length > COLUMN_LIMIT ? (
                        <li className="px-1.5 pb-1 text-[10px] text-muted">
                          +{list.length - COLUMN_LIMIT} autre(s) ·{" "}
                          <Link href={`/admin/orders?status=${step}`} className="underline hover:text-ink">
                            voir tout
                          </Link>
                        </li>
                      ) : null}
                    </ul>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title={`Paiements à vérifier · ${awaiting.length}`}>
            {awaiting.length === 0 ? (
              <p className="py-3 text-center text-[12px] text-muted">Aucun paiement en attente.</p>
            ) : (
              <ul className="space-y-2">
                {awaiting.map((p) => (
                  <li key={p.id} className="rounded-xl border border-ink/10 p-2.5 text-[11.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`/admin/orders/${p.order_id}`} className="font-semibold hover:underline">
                        {p.order_ref}
                      </Link>
                      <span className="font-medium">{formatDZD(p.amount, "fr")}</span>
                    </div>
                    <p className="text-[10.5px] text-muted">
                      {p.customer} · {fr.paymentMethods[p.method as keyof typeof fr.paymentMethods] ?? p.method}
                      {p.reference ? <> · <span dir="ltr">{p.reference}</span></> : null}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {p.receipt_path ? (
                        <a
                          href={`/api/private-files/${p.receipt_path}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-ink/20 px-2.5 py-1 text-[10px] font-medium"
                        >
                          Reçu
                        </a>
                      ) : null}
                      <form action={verifyPaymentAction} className="flex gap-1">
                        <input type="hidden" name="paymentId" value={p.id} />
                        <input type="hidden" name="back" value="processing" />
                        <button name="decision" value="paid" className="rounded-full bg-success px-2.5 py-1 text-[10px] font-semibold text-white">
                          Valider
                        </button>
                        <button name="decision" value="rejected" className="rounded-full border border-danger px-2.5 py-1 text-[10px] font-semibold text-danger">
                          Rejeter
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title={`File de production · ${jobs.length}`} actions={<Link href="/admin/production" className="text-[11px] text-muted underline hover:text-ink">Ouvrir</Link>}>
            {jobs.length === 0 ? (
              <p className="py-3 text-center text-[12px] text-muted">Aucun travail en attente.</p>
            ) : (
              <ul className="space-y-2">
                {jobs.map((j) => (
                  <li key={j.id} className="rounded-xl border border-ink/10 p-2.5 text-[11.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`/admin/orders/${j.order_id}`} className="font-semibold hover:underline">
                        {j.reference}
                      </Link>
                      <span className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${j.status === "failed" ? "bg-danger/10 text-danger" : "bg-ink text-white"}`}>
                        {j.status}
                      </span>
                    </div>
                    <p className="truncate text-[10.5px] text-muted">
                      {j.design_title} · {j.model_label}
                    </p>
                    <form action={updatePrintJobAction} className="mt-1.5 flex items-center gap-1">
                      <input type="hidden" name="jobId" value={j.id} />
                      <input type="hidden" name="back" value="processing" />
                      <select name="status" defaultValue={j.status} aria-label="Statut du travail" className="h-7 rounded-md border border-ink/15 bg-white px-1.5 text-[10.5px]">
                        {PRINT_JOB_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <input name="qcStatus" defaultValue={j.qc_status ?? ""} placeholder="QC" className="h-7 w-14 rounded-md border border-ink/15 px-1.5 text-[10.5px]" />
                      <button type="submit" className="h-7 rounded-full bg-ink px-2.5 text-[10px] font-semibold text-white">
                        OK
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
