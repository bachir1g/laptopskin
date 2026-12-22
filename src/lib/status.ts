export const ORDER_STEPS = [
  "received",
  "awaiting_confirmation",
  "confirmed",
  "compatibility_check",
  "artwork_prep",
  "production",
  "quality_control",
  "ready_to_ship",
  "shipped",
  "delivered",
] as const;

export type StatusTone = "neutral" | "lime" | "success" | "warning" | "danger" | "dark";

export const ORDER_STATUS_TONE: Record<string, StatusTone> = {
  received: "neutral",
  awaiting_confirmation: "warning",
  confirmed: "lime",
  compatibility_check: "lime",
  artwork_prep: "lime",
  production: "lime",
  quality_control: "warning",
  ready_to_ship: "success",
  shipped: "success",
  delivered: "success",
  cancelled: "danger",
};

export const PRINT_JOB_STATUSES = ["queued", "preflight", "printing", "cutting", "qc", "done", "failed"] as const;
