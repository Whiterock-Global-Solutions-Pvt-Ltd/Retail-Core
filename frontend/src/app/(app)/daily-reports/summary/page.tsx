import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { ReportNav } from "@/components/reports/ReportNav";
import { CashDifference, ReportStatusBadge } from "@/components/reports/ReportBits";
import { HeadRow, Th } from "@/components/stock/table-parts";
import { getReports } from "@/lib/report-data";
import { getSalesRecords } from "@/lib/sales-data";
import { findSalesRecord, formatSignedLKR, reportFigures } from "@/lib/reports";
import { todayLocal } from "@/lib/stock";
import { getScope } from "@/lib/scope-server";
import { scopeByShop, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

const addDays = (date: string, days: number) => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

const formatLKR = (amount: number) =>
  new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);

const buildLookup = (businesses: typeof mockBusinesses) => {
  const businessNames = new Map(businesses.map((business) => [business.id, business.name]));
  return { businessName: (businessId: (typeof mockShops)[number]["businessId"]) => businessNames.get(businessId) ?? "Unknown business" };
};

export const metadata: Metadata = { title: "Branch daily summary" };

type Props = { searchParams: Promise<{ date?: string }> };

/** One row per shop for a chosen day: who has reported, and the cash position. */
async function BranchSummaryPageContent({ searchParams }: Props) {
  await connection(); // render per request so new Date() below is allowed (Cache Components)
  const { date: asked } = await searchParams;
  const today = todayLocal();
  const date = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= today ? asked : today;
  const [allReports, sales, scope] = await Promise.all([getReports(), getSalesRecords(), getScope()]);
  const reports = scopeByShop(allReports, scope, mockShops);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const shops = scopeShops(mockShops, scope);
  const lookup = buildLookup(mockBusinesses);

  const rows = shops.map((shop) => {
    const report = reports.find((r) => r.shopId === shop.id && r.date === date);
    const sale = findSalesRecord(sales, shop.id, date);
    return { shop, report, sale, figures: report ? reportFigures(report) : null };
  });
  const sent = rows.filter((r) => r.report && r.report.status !== "Draft");
  const totalSales = rows.reduce(
    (sum, r) => sum + (r.figures?.totalSales ?? (r.sale ? r.sale.cash + r.sale.card + r.sale.other : 0)),
    0,
  );
  const totalExpenses = sent.reduce((sum, r) => sum + r.report!.expenses, 0);
  const totalDifference = sent.reduce((sum, r) => sum + r.figures!.difference, 0);

  return (
    <>
      <PageHeader eyebrow="Daily Reports" title="Branch daily summary" />
      <ReportNav pendingReviews={reports.filter((r) => r.status === "Submitted").length} />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          Day
          <input
            type="date"
            name="date"
            max={today}
            defaultValue={date}
            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900"
          />
        </label>
        <button
          type="submit"
          className="h-10 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          Show
        </button>
        <span className="flex gap-2 pb-2 text-[13px]">
          <Link href={`/daily-reports/summary?date=${addDays(date, -1)}`} className="text-brand">
            ← Previous day
          </Link>
          {date < today && (
            <Link href={`/daily-reports/summary?date=${addDays(date, 1)}`} className="text-brand">
              Next day →
            </Link>
          )}
        </span>
      </form>

      <StatGrid min={200}>
        <StatCard label="Shops reported" value={`${sent.length} of ${shops.length}`} hint={formatDate(date)} />
        <StatCard label="Total sales" value={`LKR ${formatLKR(totalSales)}`} hint="All shops, from sales records" />
        <StatCard label="Cash expenses" value={`LKR ${formatLKR(totalExpenses)}`} hint="From submitted reports" />
        <StatCard
          label="Net cash difference"
          value={`LKR ${formatSignedLKR(totalDifference)}`}
          tone={totalDifference < 0 ? "danger" : totalDifference > 0 ? "warning" : undefined}
        />
      </StatGrid>

      <Card>
        <CardHeader title={`Shops on ${formatDate(date)}`} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-sm">
            <thead>
              <HeadRow>
                <Th>Business / Shop</Th>
                <Th>Report</Th>
                <Th>Status</Th>
                <Th>Prepared by</Th>
                <Th right>Total sales</Th>
                <Th right>Expenses</Th>
                <Th right>Cash difference</Th>
                <Th right>Action</Th>
              </HeadRow>
            </thead>
            <tbody>
              {rows.map(({ shop, report, sale, figures }) => (
                <tr key={shop.id} className="border-t border-gray-100 tabular-nums">
                  <td className="p-3.5">
                    <p className="m-0 font-medium">{shop.name}</p>
                    <p className="m-0 text-xs text-muted">{lookup.businessName(shop.businessId)}</p>
                  </td>
                  <td className="p-3.5 font-semibold">{report?.id ?? <span className="font-normal text-muted">—</span>}</td>
                  <td className="p-3.5">
                    <ReportStatusBadge status={report?.status ?? "Not submitted"} />
                  </td>
                  <td className="p-3.5">{report?.preparedBy ?? <span className="text-muted">—</span>}</td>
                  <td className="p-3.5 text-right">
                    {figures ? (
                      formatLKR(figures.totalSales)
                    ) : sale ? (
                      <span className="text-muted">{formatLKR(sale.cash + sale.card + sale.other)}</span>
                    ) : (
                      <span className="text-muted">No sales</span>
                    )}
                  </td>
                  <td className="p-3.5 text-right">{report ? formatLKR(report.expenses) : <span className="text-muted">—</span>}</td>
                  <td className="p-3.5 text-right">
                    {figures ? <CashDifference value={figures.difference} /> : <span className="text-muted">—</span>}
                  </td>
                  <td className="whitespace-nowrap p-3.5 text-right">
                    {report ? (
                      <Link href={`/daily-reports/${report.id}`} className="font-medium text-brand">
                        View
                      </Link>
                    ) : (
                      <Link href={`/daily-reports/new?shop=${shop.id}&date=${date}`} className="font-medium text-brand">
                        Submit report
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 border-t border-line pt-3.5 text-[13px] text-muted">
          Grey sales figures come from the shop&apos;s sales record — the daily report for that shop isn&apos;t in yet.
        </p>
      </Card>
    </>
  );
}

export default function BranchSummaryPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <BranchSummaryPageContent searchParams={searchParams} />
    </Suspense>
  );
}
