import { requireAdmin } from "@/lib/admin";
import { all } from "@/lib/db";
import { formatDate } from "@/lib/money";
import { AdminHeader, Card, Flash } from "@/components/admin/ui";
import { Star } from "@/components/ui/icons";
import { moderateReviewAction } from "@/app/(admin)/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { saved } = await searchParams;

  const reviews = await all<{
    id: number;
    author: string;
    rating: number;
    body: string | null;
    status: string;
    is_verified: number;
    created_at: string;
    design_title: string | null;
    order_ref: string | null;
  }>(
    `SELECT r.id, r.author, r.rating, r.body, r.status, r.is_verified, r.created_at, d.title_fr AS design_title, o.reference AS order_ref
     FROM reviews r LEFT JOIN products p ON p.id = r.product_id LEFT JOIN designs d ON d.id = p.design_id
     LEFT JOIN orders o ON o.id = r.order_id ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.id DESC LIMIT 200`,
  );

  const pending = reviews.filter((r) => r.status === "pending");

  return (
    <div>
      <AdminHeader title="Avis clients" subtitle={`${pending.length} en attente de modération · ${reviews.length} au total`} />
      <Flash saved={!!saved} />

      <Card title="En attente">
        {pending.length === 0 ? (
          <p className="py-4 text-center text-[11.5px] text-muted">Aucun avis en attente.</p>
        ) : (
          <ul className="space-y-2">
            {pending.map((r) => (
              <li key={r.id} className="rounded-xl border border-ink/10 p-3 text-[11.5px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{r.author} <span className="font-normal text-muted">· {r.design_title ?? "design supprimé"}</span></p>
                    <p className="flex gap-0.5 text-clay">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={11} fill={i < r.rating ? "currentColor" : "none"} className={i < r.rating ? "" : "opacity-20"} />)}</p>
                  </div>
                  <form action={moderateReviewAction} className="flex gap-1">
                    <input type="hidden" name="id" value={r.id} />
                    <button name="decision" value="approved" className="h-7 rounded-full bg-success px-3 text-[10px] font-semibold text-white">Approuver</button>
                    <button name="decision" value="rejected" className="h-7 rounded-full border border-danger px-3 text-[10px] font-semibold text-danger">Rejeter</button>
                  </form>
                </div>
                {r.body ? <p className="mt-1 text-ink-3">{r.body}</p> : null}
                <p className="mt-0.5 text-[10px] text-muted">{formatDate(r.created_at, "fr")}{r.order_ref ? ` · ${r.order_ref}` : ""}{r.is_verified ? " · vérifié" : ""}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Tous les avis" className="mt-4">
        <ul className="divide-y divide-ink/8">
          {reviews.filter((r) => r.status !== "pending").map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[11px]">
              <span>{r.author} <span className="text-muted">· {r.design_title ?? "—"} · {r.rating}/5</span></span>
              <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${r.status === "approved" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>{r.status}</span>
            </li>
          ))}
          {reviews.filter((r) => r.status !== "pending").length === 0 ? <li className="py-3 text-center text-[11px] text-muted">Aucun avis modéré.</li> : null}
        </ul>
      </Card>
    </div>
  );
}
