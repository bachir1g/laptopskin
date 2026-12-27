import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { formatDZD, formatDate } from "@/lib/money";
import { displayPhone } from "@/lib/phone";
import { ORDER_STATUS_TONE } from "@/lib/status";
import { fr } from "@/lib/i18n/fr";
import { Badge } from "@/components/ui/badge";
import { AdminHeader, Flash } from "@/components/admin/ui";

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

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  await requireAdmin();
  const { status, error } = await searchParams;
  const activeStatus = status && (STATUSES as readonly string[]).includes(status) ? status : undefined;

  const rows = await all<{
    id: number;
    reference: string;
    customer_name: string;
    phone: string;
    wilaya: string | null;
    total: number;
    status: string;
    payment_status: string;
    payment_method: string;
    created_at: string;
    items: number;
  }>(
    `SELECT o.id, o.reference, o.customer_name, o.phone, w.name_fr AS wilaya, o.total, o.status, o.payment_status,
       o.payment_method, o.created_at,
       (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS items
     FROM orders o LEFT JOIN wilayas w ON w.code = o.wilaya_code
     ${activeStatus ? "WHERE o.status = ?" : ""}
     ORDER BY o.id DESC LIMIT 200`,
    ...(activeStatus ? [activeStatus] : []),
  );

  return (
    <div>
      <AdminHeader title="Commandes" subtitle={`${rows.length} commande(s) affichée(s)`} />
      <Flash error={error ? "Action impossible." : undefined} />

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <Link href="/admin/orders" className={`shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-medium ${!activeStatus ? "border-ink bg-ink text-white" : "border-ink/15 bg-white/70"}`}>
          Toutes
        </Link>
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className={`shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-medium ${activeStatus === s ? "border-ink bg-ink text-white" : "border-ink/15 bg-white/70"}`}>
            {fr.statuses[s]}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white/70">
        <table className="w-full min-w-[820px] text-[11.5px]">
          <thead>
            <tr className="border-b border-ink/8 text-[10px] uppercase tracking-wide text-muted">
              <th className="px-4 py-2.5 text-start font-medium">Référence</th>
              <th className="px-2 py-2.5 text-start font-medium">Client</th>
              <th className="px-2 py-2.5 text-start font-medium">Téléphone</th>
              <th className="px-2 py-2.5 text-start font-medium">Wilaya</th>
              <th className="px-2 py-2.5 text-center font-medium">Art.</th>
              <th className="px-2 py-2.5 text-end font-medium">Total</th>
              <th className="px-2 py-2.5 text-start font-medium">Statut</th>
              <th className="px-2 py-2.5 text-start font-medium">Paiement</th>
              <th className="px-4 py-2.5 text-end font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/8">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-[12px] text-muted">Aucune commande.</td>
              </tr>
            ) : (
              rows.map((o) => (
                <tr key={o.id} className="hover:bg-paper-2/50">
                  <td className="px-4 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">{o.reference}</Link></td>
                  <td className="px-2 py-2.5">{o.customer_name}</td>
                  <td className="px-2 py-2.5 text-muted" dir="ltr">{displayPhone(o.phone)}</td>
                  <td className="px-2 py-2.5 text-muted">{o.wilaya ?? "—"}</td>
                  <td className="px-2 py-2.5 text-center">{o.items}</td>
                  <td className="px-2 py-2.5 text-end font-medium">{formatDZD(o.total, "fr")}</td>
                  <td className="px-2 py-2.5"><Badge tone={ORDER_STATUS_TONE[o.status] ?? "neutral"}>{fr.statuses[o.status as keyof typeof fr.statuses] ?? o.status}</Badge></td>
                  <td className="px-2 py-2.5 text-[10.5px]">
                    <span className={o.payment_status === "paid" ? "font-semibold text-success" : o.payment_status === "awaiting_verification" ? "font-semibold text-warning" : "text-muted"}>
                      {fr.paymentStatuses[o.payment_status as keyof typeof fr.paymentStatuses] ?? o.payment_status}
                    </span>
                    <span className="block text-muted">{fr.paymentMethods[o.payment_method as keyof typeof fr.paymentMethods] ?? o.payment_method}</span>
                  </td>
                  <td className="px-4 py-2.5 text-end text-muted">{formatDate(o.created_at, "fr")}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
