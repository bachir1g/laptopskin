import type { ReactNode } from "react";

export function AdminHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{title}</h1>
        {subtitle ? <p className="mt-0.5 text-[12px] text-muted">{subtitle}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "light",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "light" | "dark" | "lime";
}) {
  const styles =
    tone === "dark"
      ? "bg-ink text-white border-ink"
      : tone === "lime"
        ? "bg-lime text-ink border-lime"
        : "bg-white/70 text-ink border-ink/10";
  return (
    <div className={`rounded-2xl border p-4 ${styles}`}>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] opacity-60">{label}</p>
      <p className="mt-1.5 text-2xl font-bold tracking-tight">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] opacity-60">{hint}</p> : null}
    </div>
  );
}

export function Flash({ saved, error, notice }: { saved?: boolean; error?: string; notice?: string }) {
  if (error) {
    return <div className="mb-4 rounded-xl border border-danger/25 bg-danger/8 px-4 py-2.5 text-[12.5px] font-medium text-danger">{error}</div>;
  }
  if (saved) {
    return (
      <div className="mb-4 rounded-xl border border-success/25 bg-success/8 px-4 py-2.5 text-[12.5px] font-medium text-success">
        {notice ?? "Enregistré."}
      </div>
    );
  }
  if (notice) {
    return <div className="mb-4 rounded-xl border border-warning/25 bg-warning/8 px-4 py-2.5 text-[12.5px] font-medium text-warning">{notice}</div>;
  }
  return null;
}

export function Card({ children, className = "", title, actions }: { children: ReactNode; className?: string; title?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-2xl border border-ink/10 bg-white/70 ${className}`}>
      {title ? (
        <div className="flex items-center justify-between gap-2 border-b border-ink/8 px-4 py-3">
          <h2 className="text-[13px] font-semibold">{title}</h2>
          {actions}
        </div>
      ) : null}
      <div className="p-4">{children}</div>
    </section>
  );
}
