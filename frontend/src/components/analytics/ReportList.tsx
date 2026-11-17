import Link from "next/link";
import { cn } from "@/lib/utils";
import { REPORTS } from "@/lib/analytics";
import type { ReportKey } from "@/types/index";

/**
 * The list of reports: a row of tabs above the report, or a panel on the right on very wide screens.
 * Keeps the current filters when switching report.
 */
export function ReportList({ current, query }: { current: ReportKey; query: string }) {
  return (
    <aside aria-label="Reports" className="order-first flex flex-col gap-2 print:hidden 2xl:order-none">
      <h2 className="m-0 hidden px-1 text-[15px] font-semibold 2xl:block">Reports</h2>
      <nav className="flex flex-wrap gap-1.5 2xl:flex-col">
        {REPORTS.map((r) => {
          const active = r.key === current;
          return (
            <Link
              key={r.key}
              href={`/reports/${r.key}?${query}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-lg border px-3 py-2 no-underline 2xl:px-3.5 2xl:py-3",
                active ? "border-brand bg-indigo-50" : "border-line bg-surface hover:bg-gray-50",
              )}
            >
              <span className={cn("block text-sm font-semibold", active ? "text-brand" : "text-gray-900")}>
                {r.letter}. {r.title}
              </span>
              <span className="mt-0.5 hidden text-xs text-muted 2xl:block">{r.blurb}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}