"use client";

import { CardField } from "@/components/ui/CardField";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { downloadCsv, todayLocal } from "@/lib/stock";

function formatLKR(amount: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}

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
  REPORT_PAGE_SIZE,
  REPORT_STATUSES,
  canEditReport,
  rangeBounds,
  reportFigures,
} from "@/lib/reports";
import {
  EmptyRow,
  EyeIcon,
  FilterSelect,
  HeadRow,
  IconLink,
  Pager,
  PencilIcon,
  Th,
  paginate,
} from "@/components/stock/table-parts";
import type { Business, Shop } from "@/types";
import type { DailyReport, ReportStatus } from "@/types/index";
import { CashDifference, ReportStatusBadge } from "./ReportBits";
import { DeleteReportButton } from "./ReportActions";

import { useApp } from "@/components/providers/AppProvider";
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

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const exportRows = () =>
    downloadCsv(`daily-reports-${today}.csv`, [
      ["Report ID", "Date", "Business", "Shop", "Prepared by", "Opening cash", "Cash sales", "Card sales", "Other sales", "Total sales", "Expenses", "Expected cash", "Closing cash", "Cash difference", "Status", "Reviewed by", "Review comment"],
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

      {/* Wide screens: compact table, related details stacked in one cell */}
      <div className="hidden xl:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <HeadRow>
              <Th>Report / date</Th>
              <Th>Business / Shop</Th>
              <Th right>Total sales</Th>
              <Th right>Expenses</Th>
              <Th right>Cash difference</Th>
              <Th>Status</Th>
              <Th right>Actions</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={7}>No daily reports match these filters.</EmptyRow>
            ) : (
              slice.map((r) => {
                const f = reportFigures(r);
                return (
                  <tr key={r.id} className="border-t border-gray-100 align-top tabular-nums hover:bg-gray-50/50">
                    <td className="whitespace-nowrap p-3.5">
                      <p className="m-0 font-semibold">{r.id}</p>
                      <p className="m-0 text-xs text-muted">{formatDate(r.date)}</p>
                    </td>
                    <td className="p-3.5">
                      <p className="m-0">{lookup.shopLabel(r.shopId)}</p>
                      <p className="m-0 text-xs text-muted">by {r.preparedBy}</p>
                    </td>
                    <td className="whitespace-nowrap p-3.5 text-right font-semibold">{formatLKR(f.totalSales)}</td>
                    <td className="whitespace-nowrap p-3.5 text-right">{formatLKR(r.expenses)}</td>
                    <td className="whitespace-nowrap p-3.5 text-right">
                      <CashDifference value={f.difference} />
                    </td>
                    <td className="p-3.5">
                      <ReportStatusBadge status={r.status} />
                      {r.review?.by && <p className="m-0 mt-1 text-xs text-muted">by {r.review.by}</p>}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2 text-right">
                      <ReportRowActions r={r} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Narrower screens: one card per report */}
      <ul className="-mx-5 my-0 flex list-none flex-col p-0 xl:hidden">
        {slice.length === 0 ? (
          <li className="p-10 text-center text-sm text-muted">No daily reports match these filters.</li>
        ) : (
          slice.map((r) => {
            const f = reportFigures(r);
            return (
              <li key={r.id} className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 text-sm tabular-nums first:border-t-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <p className="m-0 font-semibold">{lookup.shopLabel(r.shopId)}</p>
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
                    <span className="font-semibold">{formatLKR(f.totalSales)}</span>
                  </CardField>
                  <CardField label="Expenses">{formatLKR(r.expenses)}</CardField>
                  <CardField label="Cash diff.">
                    <CashDifference value={f.difference} />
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
      <IconLink href={`/sales/daily-reports/${r.id}`} label={`View ${r.id}`}>
        <EyeIcon />
      </IconLink>
      {allowed.edit && canEditReport(r) && (
        <IconLink href={`/sales/daily-reports/${r.id}/edit`} label={`Edit ${r.id}`}>
          <PencilIcon />
        </IconLink>
      )}
      {allowed.delete && <DeleteReportButton id={r.id} status={r.status} />}
    </>
  );
}