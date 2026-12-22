import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "lime" | "dark" | "clay" | "success" | "warning" | "danger" | "outline";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-paper-3 text-ink",
  lime: "bg-lime text-ink",
  dark: "bg-ink text-white",
  clay: "bg-clay/20 text-clay-deep",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
  outline: "border border-ink/20 text-ink",
};

export function Badge({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: BadgeTone; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
