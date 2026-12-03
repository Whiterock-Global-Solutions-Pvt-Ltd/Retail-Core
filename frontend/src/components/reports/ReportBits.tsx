import { type BadgeTone, Pill } from "@/components/stock/StockBadge";
import { cn } from "@/lib/utils";
import { formatSignedCurrency } from "@/lib/currency";
import type { ReportStatus } from "@/types/index";

const TONE: Record<ReportStatus, BadgeTone> = {
  Draft: "gray",
  Submitted: "blue",
  Reviewed: "green",
  Rejected: "red",
};

export function ReportStatusBadge({ status }: { status: ReportStatus | "Not submitted" }) {
  if (status === "Not submitted") return <Pill tone="amber">Not submitted</Pill>;
  return <Pill tone={TONE[status]}>{status}</Pill>;
}

/** Cash difference: plain 0, red when short, amber when over. */
export function CashDifference({ value, currency, className }: { value: number; currency?: string; className?: string }) {
  if (value === 0) return <span className={cn("text-muted", className)}>0</span>;
  return (
    <span
      className={cn(
        "inline-block rounded-md px-1.5 py-0.5 font-semibold",
        value < 0 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700",
        className,
      )}
    >
      {formatSignedCurrency(value, currency)}
    </span>
  );
}