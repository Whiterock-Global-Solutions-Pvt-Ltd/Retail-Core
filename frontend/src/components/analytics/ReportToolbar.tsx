"use client";

import { downloadCsv } from "@/lib/stock";
import { reportToCsvRows } from "@/lib/analytics";
import type { Report } from "@/types/index";

const buttonCls =
  "inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50";

/**
 * Export and print. "Export Excel" downloads a CSV file, which Excel opens directly.
 * "Print / PDF" opens the browser's print dialog — choose "Save as PDF" there for a PDF.
 */
export function ReportToolbar({ report, filename }: { report: Report; filename: string }) {
  return (
    <>
      <button
        type="button"
        className={buttonCls}
        onClick={() => downloadCsv(`${filename}.csv`, reportToCsvRows(report))}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 4v12M7 11l5 5 5-5M4 20h16" />
        </svg>
        Export Excel
      </button>
      <button type="button" className={buttonCls} onClick={() => window.print()}>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" />
        </svg>
        Print / PDF
      </button>
    </>
  );
}