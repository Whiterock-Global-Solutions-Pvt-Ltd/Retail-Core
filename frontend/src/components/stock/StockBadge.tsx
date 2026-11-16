import { cn } from "@/lib/utils";
import type { StockStatus } from "@/types/index";

const TONES = {
  green: "bg-green-50 text-green-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
  blue: "bg-indigo-50 text-indigo-700",
  gray: "bg-gray-100 text-gray-700",
} as const;

export type BadgeTone = keyof typeof TONES;

export const STOCK_STATUS_TONE: Record<StockStatus, BadgeTone> = {
  "In stock": "green",
  "Low stock": "amber",
  "Reorder level": "blue",
  "Out of stock": "red",
};

/** Small pill badge used across the Stock screens. */
export function Pill({ tone = "gray", children }: { tone?: BadgeTone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", TONES[tone])}>
      {children}
    </span>
  );
}

export function StockStatusBadge({ status }: { status: StockStatus }) {
  return <Pill tone={STOCK_STATUS_TONE[status]}>{status}</Pill>;
}