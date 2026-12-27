import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { formatDate } from "@/lib/money";
import { displayPhone } from "@/lib/phone";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { updateRequestAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

const STATUS_OPTIONS = ["new", "in_review", "added", "rejected", "done"];

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;

  const modelRequests = await all<{
    id: number;
    brand: string | null;
    model: string | null;
    product_number: string | null;
    phone: string | null;
    email: string | null;
    message: string | null;
    photo_path: string | null;
    status: string;
    admin_note: string | null;
    created_at: string;
  }>("SELECT * FROM model_requests ORDER BY id DESC LIMIT 100");

  const supportRequests = await all<{
    id: number;
    name: string;
    phone: string;
    brand: string | null;
    model: string | null;
    order_reference: string | null;
    message: string;
    image_path: string | null;
    status: string;
    admin_note: string | null;
    created_at: string;
  }>("SELECT * FROM support_requests ORDER BY id DESC LIMIT 100");

  const statusTone = (s: string) =>
    s === "new" ? "bg-lime text-ink" : s === "in_review" ? "bg-warning/15 text-warning" : s === "added" || s === "done" ? "bg-success/10 text-success" : s === "rejected" ? "bg-danger/10 text-danger" : "bg-ink/8 text-muted";

  const input = "h-7 rounded-md border border-ink/15 bg-white px-1.5 text-[10.5px]";

  return (
    <div>
      <AdminHeader title="Demandes" subtitle={`${modelRequests.length} demandes de modèle · ${supportRequests.length} messages support`} />
      <Flash saved={!!saved} error={error ? "Mise à jour impossible." : undefined} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Demandes de modèles">
          {modelRequests.length === 0 ? (
            <p className="py-4 text-center text-[11.5px] text-muted">Aucune demande.</p>
          ) : (
            <ul className="space-y-2">
              {modelRequests.map((r) => (
                <li key={r.id} className="rounded-xl border border-ink/10 p-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="font-semibold">#{r.id} · {r.brand ?? "?"} {r.model ?? ""}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${statusTone(r.status)}`}>{r.status}</span>
                  </div>
                  <p className="text-muted">
                    {r.product_number ? `PN: ${r.product_number} · ` : ""}
                    {r.phone ? <span dir="ltr">{displayPhone(r.phone)}</span> : ""} {r.email ?? ""} · {formatDate(r.created_at, "fr")}
                  </p>
                  {r.message ? <p className="mt-0.5 text-ink-3">{r.message}</p> : null}
                  {r.photo_path ? <a href={`/api/files/${r.photo_path}`} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">Photo</a> : null}
                  <form action={updateRequestAction} className="mt-1.5 flex flex-wrap items-center gap-1">
                    <input type="hidden" name="kind" value="model" />
                    <input type="hidden" name="id" value={r.id} />
                    <select name="status" defaultValue={r.status} className={input}>
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input name="adminNote" defaultValue={r.admin_note ?? ""} placeholder="Note" className={`${input} min-w-0 flex-1`} />
                    <button type="submit" className="h-7 rounded-full bg-ink px-2.5 text-[10px] font-semibold text-white">OK</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Messages support">
          {supportRequests.length === 0 ? (
            <p className="py-4 text-center text-[11.5px] text-muted">Aucun message.</p>
          ) : (
            <ul className="space-y-2">
              {supportRequests.map((r) => (
                <li key={r.id} className="rounded-xl border border-ink/10 p-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="font-semibold">#{r.id} · {r.name} · <span dir="ltr">{displayPhone(r.phone)}</span></p>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${statusTone(r.status)}`}>{r.status}</span>
                  </div>
                  <p className="text-muted">
                    {r.brand ?? ""} {r.model ?? ""} {r.order_reference ? `· ${r.order_reference}` : ""} · {formatDate(r.created_at, "fr")}
                  </p>
                  <p className="mt-0.5 text-ink-3">{r.message}</p>
                  {r.image_path ? <a href={`/api/files/${r.image_path}`} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">Image</a> : null}
                  <form action={updateRequestAction} className="mt-1.5 flex flex-wrap items-center gap-1">
                    <input type="hidden" name="kind" value="support" />
                    <input type="hidden" name="id" value={r.id} />
                    <select name="status" defaultValue={r.status} className={input}>
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input name="adminNote" defaultValue={r.admin_note ?? ""} placeholder="Note" className={`${input} min-w-0 flex-1`} />
                    <button type="submit" className="h-7 rounded-full bg-ink px-2.5 text-[10px] font-semibold text-white">OK</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
