import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { all, get } from "@/lib/db";
import { formatDZD, formatDate } from "@/lib/money";
import { ORDER_STATUS_TONE } from "@/lib/status";
import { Badge } from "@/components/ui/badge";
import { fr } from "@/lib/i18n/fr";
import { AdminHeader, StatCard, Flash, Card } from "@/components/admin/ui";
import { ArrowRight, Package, Printer, Wallet } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireAdmin();
  const { error } = await searchParams;

  const newOrders = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM orders WHERE status IN ('received','awaiting_confirmation')"))?.c ?? 0;
  const today = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM orders WHERE date(created_at) = CURRENT_DATE"))?.c ?? 0;
  const paid = (await get<{ s: number }>("SELECT COALESCE(SUM(amount), 0) AS s FROM payments WHERE status = 'paid'"))?.s ?? 0;
  const pendingPay = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM payments WHERE status = 'awaiting_verification'"))?.c ?? 0;
  const totalOrders = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM orders"))?.c ?? 0;
  const production = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM print_jobs WHERE status NOT IN ('done','failed')"))?.c ?? 0;

  const recent = await all<{
    id: number;
    reference: string;
    customer_name: string;
    total: number;
    status: string;
    payment_status: string;
    created_at: string;
    wilaya: string | null;
  }>(
    `SELECT o.id, o.reference, o.customer_name, o.total, o.status, o.payment_status, o.created_at, w.name_fr AS wilaya
     FROM orders o LEFT JOIN wilayas w ON w.code = o.wilaya_code ORDER BY o.id DESC LIMIT 8`,
  );

  const pendingPayments = await all<{ id: number; reference: string; method: string; amount: number; order_id: number }>(
    `SELECT p.id, o.reference, p.method, p.amount, p.order_id FROM payments p JOIN orders o ON o.id = p.order_id
     WHERE p.status = 'awaiting_verification' ORDER BY p.id DESC LIMIT 5`,
  );

  const queue = await all<{ id: number; status: string; design_title: string; reference: string }>(
    `SELECT pj.id, pj.status, oi.design_title, o.reference FROM print_jobs pj
     JOIN order_items oi ON oi.id = pj.order_item_id JOIN orders o ON o.id = oi.order_id
     WHERE pj.status NOT IN ('done','failed') ORDER BY pj.id DESC LIMIT 5`,
  );

  return (
    <div>
      <AdminHeader
        title="Tableau de bord"
        subtitle={`Bonjour ${user.username} · ${formatDate(new Date().toISOString(), "fr")}`}
        actions={
          <Link href="/admin/orders" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[12px] font-semibold text-white">
            Commandes <ArrowRight size={13} />
          </Link>
        }
      />
      <Flash error={error === "forbidden" ? "Accès non autorisé pour votre rôle." : undefined} />

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Nouvelles commandes" value={newOrders} tone="dark" />
        <StatCard label="Aujourd'hui" value={today} />
        <StatCard label="Encaissé" value={formatDZD(paid, "fr")} tone="lime" hint="Paiements vérifiés uniquement" />
        <StatCard label="Paiements à vérifier" value={pendingPay} />
        <StatCard label="Commandes totales" value={totalOrders} />
        <StatCard label="File de production" value={production} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card title="Commandes récentes" actions={<Link href="/admin/orders" className="text-[11px] font-medium underline underline-offset-4">Tout voir</Link>}>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-muted">Aucune commande pour le moment.</p>
          ) : (
            <div className="-mx-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-[11.5px]">
                <thead>
                  <tr className="border-b border-ink/8 text-start text-[10px] uppercase tracking-wide text-muted">
                    <th className="px-4 py-2 text-start font-medium">Référence</th>
                    <th className="px-2 py-2 text-start font-medium">Client</th>
                    <th className="px-2 py-2 text-start font-medium">Wilaya</th>
                    <th className="px-2 py-2 text-end font-medium">Total</th>
                    <th className="px-2 py-2 text-start font-medium">Statut</th>
                    <th className="px-4 py-2 text-end font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8">
                  {recent.map((o) => (
                    <tr key={o.id} className="hover:bg-paper-2/50">
                      <td className="px-4 py-2.5">
                        <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">{o.reference}</Link>
                      </td>
                      <td className="px-2 py-2.5">{o.customer_name}</td>
                      <td className="px-2 py-2.5 text-muted">{o.wilaya ?? "—"}</td>
                      <td className="px-2 py-2.5 text-end font-medium">{formatDZD(o.total, "fr")}</td>
                      <td className="px-2 py-2.5"><Badge tone={ORDER_STATUS_TONE[o.status] ?? "neutral"}>{fr.statuses[o.status as keyof typeof fr.statuses] ?? o.status}</Badge></td>
                      <td className="px-4 py-2.5 text-end text-muted">{formatDate(o.created_at, "fr")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card title="Paiements à vérifier" actions={<Wallet size={14} className="text-muted" />}>
            {pendingPayments.length === 0 ? (
              <p className="py-4 text-center text-[11.5px] text-muted">Aucun paiement en attente.</p>
            ) : (
              <ul className="space-y-1.5">
                {pendingPayments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11.5px]">
                    <Link href={`/admin/orders/${p.order_id}`} className="font-medium hover:underline">{p.reference}</Link>
                    <span className="text-muted">{p.method}</span>
                    <span className="font-semibold">{formatDZD(p.amount, "fr")}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/payments" className="mt-2 inline-block text-[11px] font-medium underline underline-offset-4">Vérifier les paiements</Link>
          </Card>

          <Card title="File de production" actions={<Printer size={14} className="text-muted" />}>
            {queue.length === 0 ? (
              <p className="py-4 text-center text-[11.5px] text-muted">Aucun travail en cours.</p>
            ) : (
              <ul className="space-y-1.5">
                {queue.map((q) => (
                  <li key={q.id} className="flex items-center justify-between gap-2 rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11.5px]">
                    <span className="truncate">{q.design_title}</span>
                    <span className="shrink-0 rounded-full bg-ink px-2 py-0.5 text-[9px] font-semibold uppercase text-white">{q.status}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/production" className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium underline underline-offset-4">
              Production <Package size={11} />
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
