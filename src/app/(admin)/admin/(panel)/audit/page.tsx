import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { formatDate } from "@/lib/money";
import { AdminHeader, Card } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  await requireAdmin(["owner", "admin"]);
  const rows = await all<{
    id: number;
    admin_name: string | null;
    action: string;
    entity: string | null;
    entity_id: string | null;
    details: string | null;
    created_at: string;
  }>("SELECT id, admin_name, action, entity, entity_id, details, created_at FROM admin_audit ORDER BY id DESC LIMIT 150");

  return (
    <div>
      <AdminHeader title="Historique d'audit" subtitle="Actions administratives enregistrées" />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[11px]">
            <thead>
              <tr className="border-b border-ink/8 text-[9.5px] uppercase tracking-wide text-muted">
                <th className="px-2 py-2 text-start font-medium">Date</th>
                <th className="px-2 py-2 text-start font-medium">Auteur</th>
                <th className="px-2 py-2 text-start font-medium">Action</th>
                <th className="px-2 py-2 text-start font-medium">Entité</th>
                <th className="px-2 py-2 text-start font-medium">Détails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {rows.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-[12px] text-muted">Aucune entrée.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-2 py-1.5 whitespace-nowrap text-muted">{formatDate(r.created_at, "fr")}</td>
                    <td className="px-2 py-1.5 font-medium">{r.admin_name ?? "—"}</td>
                    <td className="px-2 py-1.5">{r.action}</td>
                    <td className="px-2 py-1.5 text-muted">{r.entity ?? "—"}{r.entity_id ? ` #${r.entity_id}` : ""}</td>
                    <td className="px-2 py-1.5 text-muted">{r.details ?? ""}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
