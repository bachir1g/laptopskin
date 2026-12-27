import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { formatDZD, formatDate } from "@/lib/money";
import { displayPhone } from "@/lib/phone";
import { AdminHeader, Card } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  await requireAdmin();

  const customers = await all<{
    phone: string;
    name: string;
    orders: number;
    total: number;
    last: string;
    wilaya: string | null;
  }>(
    `SELECT o.phone, MAX(o.customer_name) AS name, COUNT(*) AS orders, SUM(o.total) AS total, MAX(o.created_at) AS last, MAX(w.name_fr) AS wilaya
     FROM orders o LEFT JOIN wilayas w ON w.code = o.wilaya_code
     GROUP BY o.phone ORDER BY last DESC LIMIT 200`,
  );

  const accounts = await all<{ id: number; name: string; phone: string; created_at: string }>(
    "SELECT id, name, phone, created_at FROM accounts ORDER BY id DESC LIMIT 50",
  );

  return (
    <div>
      <AdminHeader title="Clients" subtitle={`${customers.length} client(s) avec commande · ${accounts.length} compte(s)`} />
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card title="Clients par téléphone">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[11.5px]">
              <thead>
                <tr className="border-b border-ink/8 text-[10px] uppercase tracking-wide text-muted">
                  <th className="px-2 py-2 text-start font-medium">Nom</th>
                  <th className="px-2 py-2 text-start font-medium">Téléphone</th>
                  <th className="px-2 py-2 text-start font-medium">Wilaya</th>
                  <th className="px-2 py-2 text-center font-medium">Cmd</th>
                  <th className="px-2 py-2 text-end font-medium">Total</th>
                  <th className="px-2 py-2 text-end font-medium">Dernière</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {customers.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-[12px] text-muted">Aucun client.</td></tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.phone}>
                      <td className="px-2 py-2 font-medium">{c.name}</td>
                      <td className="px-2 py-2 text-muted" dir="ltr">{displayPhone(c.phone)}</td>
                      <td className="px-2 py-2 text-muted">{c.wilaya ?? "—"}</td>
                      <td className="px-2 py-2 text-center">{c.orders}</td>
                      <td className="px-2 py-2 text-end">{formatDZD(c.total, "fr")}</td>
                      <td className="px-2 py-2 text-end text-muted">{formatDate(c.last, "fr")}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Comptes créés">
          {accounts.length === 0 ? (
            <p className="py-4 text-center text-[11.5px] text-muted">Aucun compte client.</p>
          ) : (
            <ul className="space-y-1.5">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center justify-between rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11px]">
                  <span className="font-medium">{a.name}</span>
                  <span className="text-muted" dir="ltr">{displayPhone(a.phone)}</span>
                  <span className="text-[10px] text-muted">{formatDate(a.created_at, "fr")}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
            Les commandes invité sont associées au compte par numéro de téléphone vérifié à la connexion.{" "}
            <Link href="/admin/orders" className="underline underline-offset-2">Voir les commandes</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
