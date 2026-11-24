import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Small label / value block used in the card view of a table on narrow screens.
 * No "use client": plain markup, so server pages can use it directly.
 */
export function CardField({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", className)}>
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
      <div className="min-w-0 text-sm [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}
