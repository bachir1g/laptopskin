import { requireAdmin } from "@/lib/admin";
import { all, get } from "@/lib/db";
import { formatDZD } from "@/lib/money";
import { AdminHeader, Card, StatCard } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  await requireAdmin();

  const paidRevenue = await get<{ s: number; c: number }>("SELECT COALESCE(SUM(amount),0) AS s, COUNT(*) AS c FROM payments WHERE status = 'paid'") ?? { s: 0, c: 0 };
  const orderTotals = await get<{ s: number; c: number }>("SELECT COALESCE(SUM(total),0) AS s, COUNT(*) AS c FROM orders WHERE status != 'cancelled'") ?? { s: 0, c: 0 };
  const cancelled = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM orders WHERE status = 'cancelled'"))?.c ?? 0;
  const pendingPay = await get<{ c: number; s: number }>("SELECT COUNT(*) AS c, COALESCE(SUM(amount),0) AS s FROM payments WHERE status = 'awaiting_verification'") ?? { c: 0, s: 0 };

  const byStatus = await all<{ status: string; c: number }>("SELECT status, COUNT(*) AS c FROM orders GROUP BY status ORDER BY c DESC");
  const byDay = await all<{ d: string; c: number; t: number }>(
    "SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS c, SUM(total) AS t FROM orders GROUP BY d ORDER BY d DESC LIMIT 14",
  );
  const topModels = await all<{ model_label: string; c: number }>("SELECT model_label, COUNT(*) AS c FROM order_items GROUP BY model_label ORDER BY c DESC LIMIT 8");
  const topDesigns = await all<{ design_title: string; q: number; t: number }>(
    "SELECT design_title, SUM(quantity) AS q, SUM(line_total) AS t FROM order_items GROUP BY design_title ORDER BY q DESC LIMIT 8",
  );
  const byWilaya = await all<{ name: string; c: number }>(
    "SELECT w.name_fr AS name, COUNT(*) AS c FROM orders o JOIN wilayas w ON w.code = o.wilaya_code GROUP BY w.name_fr ORDER BY c DESC LIMIT 10",
  );

  const maxDay = Math.max(1, ...byDay.map((d) => d.c));
  const maxWilaya = Math.max(1, ...byWilaya.map((w) => w.c));

  return (
    <div>
      <AdminHeader title="Rapports" subtitle="Chiffres calculés à partir des transactions réellement enregistrées" />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <StatCard label="Encaissé (vérifié)" value={formatDZD(paidRevenue.s, "fr")} hint={`${paidRevenue.c} paiement(s)`} tone="lime" />
        <StatCard label="Total commandes (non encaissé)" value={formatDZD(orderTotals.s, "fr")} hint={`${orderTotals.c} commande(s)`} tone="dark" />
        <StatCard label="Paiements en attente" value={pendingPay.c} hint={formatDZD(pendingPay.s, "fr")} />
        <StatCard label="Commandes annulées" value={cancelled} />
      </div>
      <p className="mt-2 rounded-xl bg-white/60 px-3 py-2 text-[10.5px] text-muted">
        Le chiffre d&apos;affaires encaissé ne compte que les paiements validés manuellement (COD collecté, BaridiMob/CCP vérifiés). Le total des commandes inclut les paiements non encore reçus.
      </p>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Commandes par jour (14 derniers jours)">
          {byDay.length === 0 ? (
            <p className="py-4 text-center text-[11.5px] text-muted">Aucune donnée.</p>
          ) : (
            <ul className="space-y-1.5">
              {byDay.map((d) => (
                <li key={d.d} className="flex items-center gap-2 text-[11px]">
                  <span className="w-20 shrink-0 text-muted" dir="ltr">{d.d}</span>
                  <span className="h-3 rounded-full bg-ink" style={{ width: `${(d.c / maxDay) * 60}%` }} />
                  <span className="font-medium">{d.c}</span>
                  <span className="text-muted">{formatDZD(d.t, "fr")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Commandes par statut">
          <ul className="space-y-1.5">
            {byStatus.map((s) => (
              <li key={s.status} className="flex items-center justify-between rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11px]">
                <span className="font-medium">{s.status}</span>
                <span>{s.c}</span>
              </li>
            ))}
            {byStatus.length === 0 ? <li className="py-3 text-center text-[11px] text-muted">Aucune donnée.</li> : null}
          </ul>
        </Card>

        <Card title="Modèles les plus demandés">
          <ul className="space-y-1">
            {topModels.length === 0 ? <li className="py-3 text-center text-[11px] text-muted">Aucune donnée.</li> : topModels.map((m) => (
              <li key={m.model_label} className="flex justify-between rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11px]">
                <span>{m.model_label}</span><b>{m.c}</b>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Designs les plus vendus">
          <ul className="space-y-1">
            {topDesigns.length === 0 ? <li className="py-3 text-center text-[11px] text-muted">Aucune donnée.</li> : topDesigns.map((d) => (
              <li key={d.design_title} className="flex justify-between rounded-lg bg-paper-2/60 px-2.5 py-1.5 text-[11px]">
                <span>{d.design_title}</span><span>{d.q} · {formatDZD(d.t, "fr")}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Commandes par wilaya" className="xl:col-span-2">
          {byWilaya.length === 0 ? (
            <p className="py-4 text-center text-[11.5px] text-muted">Aucune donnée.</p>
          ) : (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {byWilaya.map((w) => (
                <li key={w.name} className="flex items-center gap-2 text-[11px]">
                  <span className="w-32 shrink-0 truncate text-muted">{w.name}</span>
                  <span className="h-2.5 rounded-full bg-clay" style={{ width: `${(w.c / maxWilaya) * 50}%` }} />
                  <span className="font-medium">{w.c}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
