"use client";

import { CardField } from "@/components/ui/CardField";
import { useMemo, useState, type MouseEvent } from "react";
import { useRowLink } from "@/components/ui/useRowLink";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { downloadCsv, todayLocal } from "@/lib/stock";
import { currencyOf, formatCurrency } from "@/lib/currency";

function formatDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(`${value}T00:00:00`) : value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function buildLookup(businesses: Business[], shops: Shop[]) {
  const businessesById = new Map(businesses.map((item) => [item.id, item]));
  const shopsById = new Map(shops.map((item) => [item.id, item]));

  return {
    businessName: (businessId: string) => businessesById.get(businessId)?.name ?? "Unknown business",
    shopName: (shopId: string) => shopsById.get(shopId)?.name ?? "Unknown shop",
    shopLabel: (shopId: string) => {
      return shopsById.get(shopId)?.name ?? "Unknown shop";
    },
  };
}
import {
  DATE_RANGES,
  EXTRA_FIELDS,
  OTHER_EXPENSE,
  REPORT_PAGE_SIZE,
  REPORT_STATUSES,
  canEditReport,
  emptyExtras,
  formatTime,
  rangeBounds,
  reportExpenseLines,
  reportFigures,
} from "@/lib/reports";
import {
  EmptyRow,
  FilterSelect,
  IconLink,
  Pager,
  PencilIcon,
  paginate,
} from "@/components/stock/table-parts";
import type { Business, Shop } from "@/types";
import type { DailyReport, ReportStatus } from "@/types/index";
import { CashDifference, ReportStatusBadge } from "./ReportBits";
import { DeleteReportButton } from "./ReportActions";

import { useApp } from "@/components/providers/AppProvider";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** 1333.9 → "1,333.90"; 0 or missing → "" (blank cell, like the daily sheet) */
const sheetMoney = (n: number | undefined) =>
  n ? new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) : "";
const sheetCount = (n: number | undefined) => (n ? String(n) : "");

/** "2026-11-25" → "25.11.2026 WEDNESDAY" */
function sheetDate(date: string) {
  const [y, m, d] = date.split("-");
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
  return `${d}.${m}.${y} ${day.toUpperCase()}`;
}

/** Spreadsheet-style difference: "Short 4.48", "Extra 1.31", "0" */
function SheetDifference({ value }: { value: number }) {
  if (value === 0) return <span className="text-muted">0</span>;
  const amount = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(value));
  return (
    <span className={cn("font-semibold", value < 0 ? "text-red-700" : "text-amber-700")}>
      {value < 0 ? "Short" : "Extra"} <span className="whitespace-nowrap">{amount}</span>
    </span>
  );
}

const cell = "whitespace-nowrap border-l border-gray-100 px-1.5 py-1.5 text-right";
// Headings may wrap onto two lines ("No. of / voids") so a long heading doesn't make its column wider than the numbers need
const headCell = "border-l border-gray-200 px-1.5 py-2 text-right align-bottom font-semibold leading-tight";
interface Filters {
  shopId: string;
  range: string;
  status: "" | ReportStatus;
  differences: boolean;
}
const EMPTY: Filters = { shopId: "", range: "7", status: "", differences: false };

export function ReportTable({
  reports,
  businesses,
  shops,
}: {
  reports: DailyReport[];
  businesses: Business[];
  shops: Shop[];
}) {
  // Click anywhere on a row / card → open the report (the shop name stays a real link for keyboard users)
  const openRow = useRowLink();
  const openReport = (e: MouseEvent, id: string) => openRow(e, `/sales/daily-reports/${id}`);
  const lookup = useMemo(() => buildLookup(businesses, shops), [businesses, shops]);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);
  const today = todayLocal();

  const filtered = useMemo(() => {
    const bounds = rangeBounds(filters.range, today);
    return reports.filter((r) => {
      if (filters.shopId && r.shopId !== filters.shopId) return false;
      if (filters.status && r.status !== filters.status) return false;
      if (bounds && (r.date < bounds[0] || r.date > bounds[1])) return false;
      if (filters.differences && reportFigures(r).difference === 0) return false;
      return true;
    });
  }, [reports, filters, today]);

  const { slice, pages, current, summary } = paginate(filtered, page, REPORT_PAGE_SIZE, "reports");

  // One column per expense category used in the shown reports, A–Z with "Other" last.
  const expenseCols = useMemo(() => {
    const names = [...new Set(filtered.flatMap(reportExpenseLines).map((l) => l.name))];
    return names.sort((a, b) => (a === OTHER_EXPENSE ? 1 : b === OTHER_EXPENSE ? -1 : a.localeCompare(b)));
  }, [filtered]);
  const expenseAmount = (r: DailyReport, name: string) =>
    reportExpenseLines(r)
      .filter((l) => l.name === name)
      .reduce((sum, l) => sum + l.amount, 0);
  // Till / bill-payment columns only when at least one shown report has a figure (the CSV export keeps all of them)
  const extraCols = useMemo(() => EXTRA_FIELDS.filter((x) => filtered.some((r) => r.extras?.[x.key])), [filtered]);
  const columnCount = extraCols.length + expenseCols.length + 9;

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const exportRows = () =>
    downloadCsv(`daily-reports-${today}.csv`, [
      ["Report ID", "Date", "Business", "Shop", "Prepared by", "Opening cash", "Cash sales", "Card sales", "Other sales", "Total sales", "Expenses", "Expected cash", "Closing cash", "Cash difference", ...EXTRA_FIELDS.map((x) => x.label), ...expenseCols.map((n) => `Expense: ${n}`), "Opening time", "Closing time", "Status", "Reviewed by", "Review comment"],
      ...filtered.map((r) => {
        const f = reportFigures(r);
        return [
          r.id,
          r.date,
          lookup.businessName(r.businessId),
          lookup.shopName(r.shopId),
          r.preparedBy,
          r.openingCash,
          r.cashSales,
          r.cardSales,
          r.otherSales,
          f.totalSales,
          r.expenses,
          f.expectedCash,
          r.closingCash,
          f.difference,
          ...EXTRA_FIELDS.map((x) => (r.extras ?? emptyExtras())[x.key]),
          ...expenseCols.map((n) => expenseAmount(r, n)),
          r.extras?.openingTime ?? "",
          r.extras?.closingTime ?? "",
          r.status,
          r.review?.by ?? "",
          r.review?.comment ?? "",
        ];
      }),
    ]);

  return (
    <Card>
      <div className="-mx-1 flex flex-wrap items-end gap-3 border-b border-line pb-4">
        <FilterSelect
          label="Business / Shop"
          value={filters.shopId}
          onChange={(v) => set("shopId", v)}
          options={[{ value: "", label: "All shops" }, ...shops.map((s) => ({ value: s.id, label: lookup.shopLabel(s.id) }))]}
        />
        <FilterSelect label="Date range" value={filters.range} onChange={(v) => set("range", v)} options={DATE_RANGES} />
        <FilterSelect
          label="Status"
          value={filters.status}
          onChange={(v) => set("status", v as Filters["status"])}
          options={[{ value: "", label: "All" }, ...REPORT_STATUSES.map((s) => ({ value: s, label: s }))]}
        />
        <label className="flex h-10 items-center gap-2 text-[13px] text-gray-700">
          <input type="checkbox" checked={filters.differences} onChange={(e) => set("differences", e.target.checked)} />
          Only cash differences
        </label>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setFilters(EMPTY);
            setPage(1);
          }}
        >
          Clear filters
        </Button>
        <span className="ml-auto">
          <Button variant="secondary" onClick={exportRows}>
            Export
          </Button>
        </span>
      </div>

      {/* Wider screens: the daily sheet — one row per shop, grouped by day */}
      <div className="-mx-5 hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-[13px] tabular-nums">
          <thead>
            <tr className="bg-gray-50 text-[11px] uppercase tracking-wide text-muted">
              <th scope="col" className="sticky left-0 z-10 bg-gray-50 px-3 py-2 text-left align-bottom font-semibold">
                Shop
              </th>
              <th scope="col" className={headCell}>Sales</th>
              <th scope="col" className={headCell}>Cash</th>
              <th scope="col" className={headCell}>Card</th>
              <th scope="col" className={headCell}>Difference</th>
              {extraCols.map((x) => (
                <th key={x.key} scope="col" className={headCell}>
                  {x.label}
                </th>
              ))}
              <th scope="col" className={headCell}>Expenses</th>
              {expenseCols.map((n) => (
                <th key={`exp-${n}`} scope="col" className={headCell} title={`Cash expense: ${n}`}>
                  {n}
                </th>
              ))}
              <th scope="col" className={headCell}>Hours</th>
              <th scope="col" className={cn(headCell, "text-left")}>Status</th>
              <th scope="col" className={headCell}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={columnCount}>No daily reports match these filters.</EmptyRow>
            ) : (
              slice.map((r, i) => {
                const f = reportFigures(r);
                const x = r.extras ?? emptyExtras();
                const newDay = i === 0 || slice[i - 1].date !== r.date;
                return [
                  newDay && (
                    <tr key={`day-${r.date}`}>
                      <th
                        scope="colgroup"
                        colSpan={columnCount}
                        className="border-t border-gray-200 bg-white px-0 pb-1.5 pt-3 text-left text-[13px] font-bold text-brand"
                      >
                        {/* The cell spans the whole table, so "sticky" on it does nothing. The label inside sticks instead,
                            so the date stays in view when the sheet is scrolled sideways. */}
                        <span className="sticky left-0 inline-block bg-white px-3">{sheetDate(r.date)}</span>
                      </th>
                    </tr>
                  ),
                  <tr key={r.id} onClick={(e) => openReport(e, r.id)} className="group cursor-pointer border-t border-gray-100 hover:bg-gray-50">
                    <th scope="row" className="sticky left-0 z-10 bg-white px-3 py-1.5 text-left font-semibold group-hover:bg-gray-50">
                      <Link href={`/sales/daily-reports/${r.id}`} className="text-gray-900 no-underline hover:underline" title={`${r.id} · by ${r.preparedBy}`}>
                        {lookup.shopLabel(r.shopId)}
                      </Link>
                      <span className="block text-[11px] font-normal text-muted">{r.id}</span>
                    </th>
                    <td className={cn(cell, "font-semibold")}>{sheetMoney(f.totalSales)}</td>
                    <td className={cell}>{sheetMoney(r.cashSales)}</td>
                    <td className={cell}>{sheetMoney(r.cardSales)}</td>
                    <td className={cn(cell, "whitespace-normal")}>
                      <SheetDifference value={f.difference} />
                    </td>
                    {extraCols.map((e) => (
                      <td key={e.key} className={cell}>
                        {e.kind === "count" ? sheetCount(x[e.key]) : sheetMoney(x[e.key])}
                      </td>
                    ))}
                    <td className={cn(cell, "font-semibold")}>{sheetMoney(r.expenses)}</td>
                    {expenseCols.map((n) => (
                      <td key={`exp-${n}`} className={cell}>
                        {sheetMoney(expenseAmount(r, n))}
                      </td>
                    ))}
                    {/* Opening time over closing time, one column instead of two */}
                    <td className={cn(cell, "leading-tight")}>
                      {x.openingTime && <span className="block">{formatTime(x.openingTime)}</span>}
                      {x.closingTime && <span className="block text-muted">{formatTime(x.closingTime)}</span>}
                    </td>
                    <td className={cn(cell, "text-left")}>
                      <ReportStatusBadge status={r.status} />
                    </td>
                    <td className={cn(cell, "py-1")}>
                      <ReportRowActions r={r} />
                    </td>
                  </tr>,
                ];
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Narrower screens: one card per report */}
      <ul className="-mx-5 my-0 flex list-none flex-col p-0 md:hidden">
        {slice.length === 0 ? (
          <li className="p-10 text-center text-sm text-muted">No daily reports match these filters.</li>
        ) : (
          slice.map((r) => {
            const f = reportFigures(r);
            const currency = currencyOf(shops.find((s) => s.id === r.shopId));
            const money = (n: number) => formatCurrency(n, currency);
            return (
              <li
                key={r.id}
                onClick={(e) => openReport(e, r.id)}
                className="flex cursor-pointer flex-col gap-3 border-t border-gray-100 px-5 py-4 text-sm tabular-nums first:border-t-0 hover:bg-gray-50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <Link href={`/sales/daily-reports/${r.id}`} className="m-0 font-semibold text-gray-900 no-underline hover:underline">
                      {lookup.shopLabel(r.shopId)}
                    </Link>
                    <p className="m-0 text-xs text-muted">
                      {r.id} · {formatDate(r.date)} · by {r.preparedBy}
                    </p>
                  </div>
                  <div className="shrink-0 whitespace-nowrap">
                    <ReportRowActions r={r} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                  <CardField label="Total sales">
                    <span className="font-semibold">{money(f.totalSales)}</span>
                  </CardField>
                  <CardField label="Cash">{money(r.cashSales)}</CardField>
                  <CardField label="Card">{money(r.cardSales)}</CardField>
                  <CardField label="Cash diff.">
                    <CashDifference value={f.difference} currency={currency} />
                  </CardField>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ReportStatusBadge status={r.status} />
                  {r.review?.by && <span className="text-xs text-muted">Reviewed by {r.review.by}</span>}
                </div>
              </li>
            );
          })
        )}
      </ul>

      <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
    </Card>
  );
}

function ReportRowActions({ r }: { r: DailyReport }) {
  const allowed = useApp().access("sales.dailyReports");
  return (
    <>
      {allowed.edit && canEditReport(r) && (
        <IconLink href={`/sales/daily-reports/${r.id}/edit`} label={`Edit ${r.id}`}>
          <PencilIcon />
        </IconLink>
      )}
      {allowed.delete && <DeleteReportButton id={r.id} status={r.status} />}
    </>
  );
}