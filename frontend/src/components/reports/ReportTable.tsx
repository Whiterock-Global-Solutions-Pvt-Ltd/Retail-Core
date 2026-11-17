"use client";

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
      const shop = shopsById.get(shopId);
      if (!shop) return "Unknown shop";
      const businessName = shop.businessId ? businessesById.get(shop.businessId)?.name : "";
      return businessName ? `${businessName} / ${shop.name}` : shop.name;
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

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-collapse text-sm">
          <thead>
            <HeadRow>
              <Th>Report ID</Th>
              <Th>Date</Th>
              <Th>Business / Shop</Th>
              <Th>Prepared by</Th>
              <Th right>Total sales</Th>
              <Th right>Expenses</Th>
              <Th right>Cash difference</Th>
              <Th>Status</Th>
              <Th>Reviewed by</Th>
              <Th right>Actions</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={10}>No daily reports match these filters.</EmptyRow>
            ) : (
              slice.map((r) => {
                const f = reportFigures(r);
                return (
                  <tr key={r.id} className="border-t border-gray-100 tabular-nums hover:bg-gray-50/50">
                    <td className="whitespace-nowrap p-3.5 font-semibold">{r.id}</td>
                    <td className="whitespace-nowrap p-3.5">{formatDate(r.date)}</td>
                    <td className="p-3.5">{lookup.shopLabel(r.shopId)}</td>
                    <td className="p-3.5">{r.preparedBy}</td>
                    <td className="p-3.5 text-right font-semibold">{formatLKR(f.totalSales)}</td>
                    <td className="p-3.5 text-right">{formatLKR(r.expenses)}</td>
                    <td className="p-3.5 text-right">
                      <CashDifference value={f.difference} />
                    </td>
                    <td className="p-3.5">
                      <ReportStatusBadge status={r.status} />
                    </td>
                    <td className="p-3.5">{r.review?.by ?? <span className="text-muted">—</span>}</td>
                    <td className="whitespace-nowrap px-3.5 py-2 text-right">
                      <IconLink href={`/daily-reports/${r.id}`} label={`View ${r.id}`}>
                        <EyeIcon />
                      </IconLink>
                      {canEditReport(r) && (
                        <IconLink href={`/daily-reports/${r.id}/edit`} label={`Edit ${r.id}`}>
                          <PencilIcon />
                        </IconLink>
                      )}
                      <DeleteReportButton id={r.id} status={r.status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
    </Card>
  );
}