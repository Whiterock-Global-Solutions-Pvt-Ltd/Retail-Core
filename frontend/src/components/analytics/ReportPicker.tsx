"use client";

import { useRouter } from "next/navigation";
import { REPORTS } from "@/lib/analytics";
import type { ReportKey } from "@/types/index";

/**
 * "Report" dropdown in the filter bar: switches report straight away, keeping the current filters.
 * It has no name, so it isn't sent with the "View report" form.
 */
export function ReportPicker({ current, query, className }: { current: ReportKey; query: string; className?: string }) {
  const router = useRouter();
  return (
    <select
      aria-label="Report"
      value={current}
      onChange={(e) => {
        // Don't let the filter form apply too (it would reload the old report)
        e.stopPropagation();
        router.push(`/reports/${e.target.value}?${query}`);
      }}
      className={className}
    >
      {REPORTS.map((r) => (
        <option key={r.key} value={r.key}>
          {r.letter}. {r.title}
        </option>
      ))}
    </select>
  );
}
