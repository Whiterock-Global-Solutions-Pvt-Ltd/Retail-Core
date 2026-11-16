import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: ReactNode;
  /** e.g. { value: "8.2%", direction: "up", label: "vs yesterday" } */
  trend?: { value: string; direction: "up" | "down"; label?: string };
  hint?: string;
  tone?: "default" | "success" | "warning" | "danger";
}

const valueTone = {
  default: "text-ink",
  success: "text-green-700",
  warning: "text-amber-700",
  danger: "text-red-700",
};

export function StatCard({ label, value, trend, hint, tone = "default" }: StatCardProps) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[13px] text-muted">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold tabular-nums", valueTone[tone])}>{value}</p>
      {trend && (
        <p className={cn("mt-1.5 flex items-center gap-1 text-xs font-medium", trend.direction === "up" ? "text-green-700" : "text-red-700")}>
          {trend.direction === "up" ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}
          {trend.value} {trend.label}
        </p>
      )}
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Responsive grid of StatCards. */
export function StatGrid({ children, min = 180 }: { children: ReactNode; min?: number }) {
  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))` }}>
      {children}
    </div>
  );
}
