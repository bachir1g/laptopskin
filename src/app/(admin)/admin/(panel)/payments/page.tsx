import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { formatDZD, formatDate } from "@/lib/money";
import { fr } from "@/lib/i18n/fr";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { verifyPaymentAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;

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
    `SELECT p.id, p.method, p.amount, p.reference, p.receipt_path, p.created_at, o.reference AS order_ref, o.id AS order_id, o.customer_name AS customer
     FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.status = 'awaiting_verification' ORDER BY p.id DESC`,
  );

  const recent = await all<{
    id: number;
    method: string;
    amount: number;
    status: string;
    reference: string | null;
    verified_by: string | null;
    created_at: string;
    order_ref: string;
    order_id: number;
  }>(
    `SELECT p.id, p.method, p.amount, p.status, p.reference, p.verified_by, p.created_at, o.reference AS order_ref, o.id AS order_id
     FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.status != 'awaiting_verification' ORDER BY p.id DESC LIMIT 30`,
  );

  const totalPaid = (await all<{ s: number }>("SELECT COALESCE(SUM(amount), 0) AS s FROM payments WHERE status = 'paid'"))[0]?.s ?? 0;

  return (
    <div>
      <AdminHeader title="Paiements" subtitle={`Encaissé (vérifié) : ${formatDZD(totalPaid, "fr")} · ${awaiting.length} en attente de vérification`} />
      <Flash saved={!!saved} error={error ? "Action impossible." : undefined} />

      <Card title="À vérifier" className="mb-4">
        {awaiting.length === 0 ? (
          <p className="py-4 text-center text-[12px] text-muted">Aucun paiement en attente.</p>
        ) : (
          <ul className="space-y-2">
            {awaiting.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/10 p-3 text-[11.5px]">
                <div>
                  <Link href={`/admin/orders/${p.order_id}`} className="font-semibold hover:underline">{p.order_ref}</Link>
                  <span className="text-muted"> · {p.customer}</span>
                  <p className="text-muted">
                    {fr.paymentMethods[p.method as keyof typeof fr.paymentMethods] ?? p.method} · {formatDZD(p.amount, "fr")}
                    {p.reference ? <> · Réf: <span dir="ltr">{p.reference}</span></> : null}
                  </p>
                  <p className="text-[10px] text-muted">{formatDate(p.created_at, "fr")}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {p.receipt_path ? (
                    <a href={`/api/private-files/${p.receipt_path}`} target="_blank" rel="noreferrer" className="rounded-full border border-ink/20 px-3 py-1 text-[10.5px] font-medium">
                      Reçu
                    </a>
                  ) : (
                    <span className="text-[10px] text-muted">Sans reçu</span>
                  )}
                  <form action={verifyPaymentAction} className="flex gap-1">
                    <input type="hidden" name="paymentId" value={p.id} />
                    <button name="decision" value="paid" className="rounded-full bg-success px-3 py-1 text-[10.5px] font-semibold text-white">Valider</button>
                    <button name="decision" value="rejected" className="rounded-full border border-danger px-3 py-1 text-[10.5px] font-semibold text-danger">Rejeter</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Historique récent">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-[11.5px]">
            <thead>
              <tr className="border-b border-ink/8 text-[10px] uppercase tracking-wide text-muted">
                <th className="px-2 py-2 text-start font-medium">Commande</th>
                <th className="px-2 py-2 text-start font-medium">Méthode</th>
                <th className="px-2 py-2 text-end font-medium">Montant</th>
                <th className="px-2 py-2 text-start font-medium">Statut</th>
                <th className="px-2 py-2 text-start font-medium">Réf</th>
                <th className="px-2 py-2 text-start font-medium">Vérifié par</th>
                <th className="px-2 py-2 text-end font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {recent.map((p) => (
                <tr key={p.id}>
                  <td className="px-2 py-2"><Link href={`/admin/orders/${p.order_id}`} className="font-medium hover:underline">{p.order_ref}</Link></td>
                  <td className="px-2 py-2">{p.method}</td>
                  <td className="px-2 py-2 text-end">{formatDZD(p.amount, "fr")}</td>
                  <td className="px-2 py-2"><span className={p.status === "paid" ? "font-semibold text-success" : p.status === "rejected" ? "font-semibold text-danger" : "text-muted"}>{p.status}</span></td>
                  <td className="px-2 py-2 text-muted" dir="ltr">{p.reference ?? "—"}</td>
                  <td className="px-2 py-2 text-muted">{p.verified_by ?? "—"}</td>
                  <td className="px-2 py-2 text-end text-muted">{formatDate(p.created_at, "fr")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
