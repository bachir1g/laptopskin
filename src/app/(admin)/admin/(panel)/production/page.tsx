import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { fr } from "@/lib/i18n/fr";
import { COVERAGE_LABELS } from "@/lib/print";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { updatePrintJobAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

const JOB_STATUSES = ["queued", "preflight", "printing", "cutting", "qc", "done", "failed"] as const;

export default async function AdminProductionPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;

  const jobs = await all<{
    id: number;
    status: string;
    qc_status: string | null;
    qc_note: string | null;
    design_title: string;
    coverage: string;
    material_name: string;
    model_label: string;
    reference: string;
    order_id: number;
    created_at: string;
  }>(
    `SELECT pj.id, pj.status, pj.qc_status, pj.qc_note, oi.design_title, oi.coverage, oi.material_name, oi.model_label,
       o.reference, o.id AS order_id, pj.created_at
     FROM print_jobs pj JOIN order_items oi ON oi.id = pj.order_item_id JOIN orders o ON o.id = oi.order_id
     ORDER BY CASE pj.status WHEN 'failed' THEN 0 WHEN 'queued' THEN 1 WHEN 'preflight' THEN 2 WHEN 'printing' THEN 3 WHEN 'cutting' THEN 4 WHEN 'qc' THEN 5 ELSE 6 END, pj.id DESC
     LIMIT 150`,
  );

  const counts = JOB_STATUSES.map((s) => ({ status: s, count: jobs.filter((j) => j.status === s).length }));

  return (
    <div>
      <AdminHeader title="Production" subtitle="File d'impression, découpe et contrôle qualité" />
      <Flash saved={!!saved} error={error ? "Mise à jour impossible." : undefined} />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {counts.map((c) => (
          <span key={c.status} className="rounded-full border border-ink/15 bg-white/70 px-3 py-1 text-[11px] font-medium">
            {c.status} · {c.count}
          </span>
        ))}
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[11.5px]">
            <thead>
              <tr className="border-b border-ink/8 text-[10px] uppercase tracking-wide text-muted">
                <th className="px-2 py-2 text-start font-medium">Job</th>
                <th className="px-2 py-2 text-start font-medium">Commande</th>
                <th className="px-2 py-2 text-start font-medium">Design</th>
                <th className="px-2 py-2 text-start font-medium">Modèle</th>
                <th className="px-2 py-2 text-start font-medium">Couverture</th>
                <th className="px-2 py-2 text-start font-medium">Statut</th>
                <th className="px-2 py-2 text-start font-medium">Mise à jour</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {jobs.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-[12px] text-muted">Aucun travail d&apos;impression.</td></tr>
              ) : (
                jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="px-2 py-2 font-medium">#{j.id}</td>
                    <td className="px-2 py-2"><a href={`/admin/orders/${j.order_id}`} className="font-medium hover:underline">{j.reference}</a></td>
                    <td className="px-2 py-2">{j.design_title}<span className="block text-[10px] text-muted">{j.material_name}</span></td>
                    <td className="px-2 py-2 text-muted">{j.model_label}</td>
                    <td className="px-2 py-2 text-muted">{COVERAGE_LABELS[j.coverage]?.fr ?? j.coverage}</td>
                    <td className="px-2 py-2">
                      <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${j.status === "failed" ? "bg-danger/10 text-danger" : j.status === "done" ? "bg-success/10 text-success" : "bg-ink text-white"}`}>
                        {j.status}
                      </span>
                      {j.qc_status ? <span className="ms-1 text-[9.5px] text-muted">QC: {j.qc_status}</span> : null}
                    </td>
                    <td className="px-2 py-2">
                      <form action={updatePrintJobAction} className="flex flex-wrap items-center gap-1">
                        <input type="hidden" name="jobId" value={j.id} />
                        <select name="status" defaultValue={j.status} className="h-7 rounded-md border border-ink/15 bg-white px-1.5 text-[10.5px]">
                          {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <input name="qcStatus" defaultValue={j.qc_status ?? ""} placeholder="QC" className="h-7 w-16 rounded-md border border-ink/15 px-1.5 text-[10.5px]" />
                        <input name="qcNote" defaultValue={j.qc_note ?? ""} placeholder="Note" className="h-7 w-24 rounded-md border border-ink/15 px-1.5 text-[10.5px]" />
                        <button type="submit" className="h-7 rounded-full bg-ink px-2.5 text-[10px] font-semibold text-white">{fr.admin.updateJob}</button>
                      </form>
                    </td>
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
