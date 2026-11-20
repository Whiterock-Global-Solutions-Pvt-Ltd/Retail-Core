import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Status } from "@/types";

export type Tone = "success" | "warning" | "danger" | "neutral" | "info";

const tones: Record<Tone, string> = {
  success: "bg-green-50 text-green-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
  neutral: "bg-gray-100 text-gray-700",
  info: "bg-blue-50 text-blue-700",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

/** Which colour each status gets — one place to change it for the whole system. */
export const STATUS_TONE: Record<Status, Tone> = {
  Active: "success",
  Approved: "success",
  Reviewed: "success",
  Saved: "success",
  Present: "success",
  "In stock": "success",
  Paid: "success",
  Pending: "warning",
  Submitted: "warning",
  Late: "warning",
  "Half-day": "warning",
  "Low stock": "warning",
  "Reorder level": "warning",
  Upcoming: "warning",
  "Partly paid": "warning",
  Rejected: "danger",
  "Needs attention": "danger",
  Absent: "danger",
  "Out of stock": "danger",
  Expired: "danger",
  Suspended: "danger",
  Overdue: "danger",
  Inactive: "neutral",
  Draft: "neutral",
  Void: "neutral",
  "Not reviewed": "neutral",
  Holiday: "info",
};

/** <StatusBadge status="Approved" /> picks the right colour automatically. */
export function StatusBadge({ status }: { status: Status }) {
  return <Badge tone={STATUS_TONE[status]}>{status}</Badge>;
}
