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
          <p className={`eyebrow mb-3 flex items-center gap-2 ${align === "center" ? "justify-center" : ""} ${dark ? "text-lime" : "text-vermilion"}`}>
            <span aria-hidden="true" className={`inline-block h-px w-6 ${dark ? "bg-lime" : "bg-vermilion"}`} />
            {eyebrow}
          </p>
        ) : null}
        <h2 className={`display-title text-balance text-[clamp(1.9rem,3.4vw,3rem)] ${dark ? "text-white" : "text-ink"}`}>{title}</h2>
        {subtitle ? (
          <p className={`mt-3 max-w-xl text-sm md:text-[15px] ${align === "center" ? "mx-auto" : ""} ${dark ? "text-white/60" : "text-muted"}`}>
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
