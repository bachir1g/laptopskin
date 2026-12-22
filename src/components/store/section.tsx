import type { ReactNode } from "react";

export function SectionHead({
  eyebrow,
  title,
  subtitle,
  action,
  dark = false,
  align = "start",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  dark?: boolean;
  align?: "start" | "center";
}) {
  return (
    <div
      className={`mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10 ${
        align === "center" ? "flex-col items-center text-center" : ""
      }`}
    >
      <div className={align === "center" ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow ? (
          <p className={`mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${dark ? "text-lime" : "text-clay-deep"}`}>
            {eyebrow}
          </p>
        ) : null}
        <h2 className={`text-balance text-2xl font-semibold tracking-tight md:text-[32px] md:leading-[1.15] ${dark ? "text-white" : "text-ink"}`}>
          {title}
        </h2>
        {subtitle ? (
          <p className={`mt-2 max-w-xl text-sm md:text-[15px] ${dark ? "text-white/60" : "text-muted"}`}>{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
