import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface DetailItem {
  label: string;
  value: ReactNode;
  /** Small icon shown in a tinted square before the label. */
  icon?: ReactNode;
  /** Take two columns (e.g. an address), so it can share a row instead of using a whole one. */
  wide?: boolean;
  /** Take the whole row, e.g. for notes. */
  full?: boolean;
}

/**
 * Details laid out as a grid: small label above each value, 1 → 2 → 3 columns.
 * Use this in wide cards; in a narrow side column, KeyValueList (label left, value right) reads better.
 * Plain markup (no "use client"), so server pages can use it directly.
 */
export function DetailGrid({ items, columns = 3 }: { items: DetailItem[]; columns?: 2 | 3 }) {
  return (
    <dl className={cn("m-0 grid gap-x-6 gap-y-4 sm:grid-cols-2", columns === 3 && "xl:grid-cols-3")}>
      {items.map((item) => (
        <div
          key={item.label}
          className={cn("flex min-w-0 items-center gap-3", item.wide && "sm:col-span-2", item.full && "sm:col-span-full")}
        >
          {item.icon && (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <div className="flex min-w-0 flex-col">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">{item.label}</dt>
            <dd className="m-0 text-sm font-medium text-ink [overflow-wrap:anywhere]">{item.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
