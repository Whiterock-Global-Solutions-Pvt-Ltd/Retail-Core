import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { CardField } from "@/components/ui/CardField";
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
import { getReports } from "@/lib/reports/data";
import { reportFigures } from "@/lib/reports";
import { currencyOf, formatCurrency } from "@/lib/currency";
import { todayLocal } from "@/lib/stock";
import { getScope } from "@/lib/scope/server";
import { scopeByShop, scopeShops } from "@/lib/scope";
import { mockShops } from "@/lib/mock/data";

const addDays = (date: string, days: number) => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));


export const metadata: Metadata = { title: "Branch daily summary" };

type Props = { searchParams: Promise<{ date?: string }> };

/** One row per shop for a chosen day: who has reported, and the cash position. */
async function BranchSummaryPageContent({ searchParams }: Props) {
  await connection(); // render per request so new Date() below is allowed (Cache Components)
  const { date: asked } = await searchParams;
  const today = todayLocal();
  const date = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= today ? asked : today;
  const [allReports, scope] = await Promise.all([getReports(), getScope()]);
  const reports = scopeByShop(allReports, scope, mockShops);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const shops = scopeShops(mockShops, scope);

  const rows = shops.map((shop) => {
    const report = reports.find((r) => r.shopId === shop.id && r.date === date);
    return { shop, report, figures: report ? reportFigures(report) : null };
  });
  const sent = rows.filter((r) => r.report && r.report.status !== "Draft");
  // Drafts aren't final yet, so only sent reports count
  const totalSales = sent.reduce((sum, r) => sum + r.figures!.totalSales, 0);
  const totalExpenses = sent.reduce((sum, r) => sum + r.report!.expenses, 0);
  const totalDifference = sent.reduce((sum, r) => sum + r.figures!.difference, 0);

  return (
    <>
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
          <Link href={`/sales/daily-reports/summary?date=${addDays(date, -1)}`} className="text-brand">
            ← Previous day
          </Link>
          {date < today && (
            <Link href={`/sales/daily-reports/summary?date=${addDays(date, 1)}`} className="text-brand">
              Next day →
            </Link>
          )}
        </span>
      </form>

      <Card>
        <CardHeader title={`Shops on ${formatDate(date)}`} />
        {/* Wide screens: compact table */}
        <div className="hidden xl:block">
          <table className="w-full border-collapse text-sm">
            <thead>
              <HeadRow>
                <Th>Business / Shop</Th>
                <Th>Status</Th>
                <Th right>Total sales</Th>
                <Th right>Expenses</Th>
                <Th right>Cash difference</Th>
                <Th right>Action</Th>
              </HeadRow>
            </thead>
            <tbody>
              {rows.map(({ shop, report, figures }) => (
                <tr key={shop.id} className="border-t border-gray-100 align-top tabular-nums">
                  <td className="p-3.5">
                    <p className="m-0 font-medium">{shop.name}</p>
                    {report && (
                      <p className="m-0 text-xs text-muted">
                        {report.id} · by {report.preparedBy}
                      </p>
                    )}
                  </td>
                  <td className="p-3.5">
                    <ReportStatusBadge status={report?.status ?? "Not submitted"} />
                  </td>
                  <td className="whitespace-nowrap p-3.5 text-right">
                    <SalesFigure report={report} total={figures?.totalSales} currency={currencyOf(shop)} />
                  </td>
                  <td className="whitespace-nowrap p-3.5 text-right">
                    {report ? formatCurrency(report.expenses, currencyOf(shop)) : <span className="text-muted">—</span>}
                  </td>
                  <td className="whitespace-nowrap p-3.5 text-right">
                    {figures ? <CashDifference value={figures.difference} currency={currencyOf(shop)} /> : <span className="text-muted">—</span>}
                  </td>
                  <td className="whitespace-nowrap p-3.5 text-right">
                    <ShopAction shopId={shop.id} reportId={report?.id} date={date} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Narrower screens: one card per shop */}
        <ul className="-mx-5 my-0 flex list-none flex-col p-0 xl:hidden">
          {rows.map(({ shop, report, figures }) => (
            <li key={shop.id} className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 text-sm tabular-nums first:border-t-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="m-0 font-medium">{shop.name}</p>
                  {report && (
                    <p className="m-0 text-xs text-muted">
                      {report.id} · by {report.preparedBy}
                    </p>
                  )}
                </div>
                <ReportStatusBadge status={report?.status ?? "Not submitted"} />
              </div>
              {report && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                  <CardField label="Total sales">
                    <SalesFigure report={report} total={figures?.totalSales} currency={currencyOf(shop)} />
                  </CardField>
                  <CardField label="Expenses">{formatCurrency(report.expenses, currencyOf(shop))}</CardField>
                  <CardField label="Cash diff.">
                    {figures ? <CashDifference value={figures.difference} currency={currencyOf(shop)} /> : "—"}
                  </CardField>
                </div>
              )}
              <div>
                <ShopAction shopId={shop.id} reportId={report?.id} date={date} />
              </div>
            </li>
          ))}
        </ul>
        <p className="m-0 border-t border-line pt-3.5 text-[13px] text-muted">
          Grey sales figures are from a draft report and aren&apos;t counted in the totals until it&apos;s submitted.
        </p>
      </Card>
    </>
  );
}

/** Total sales, grey when it's from a draft that isn't counted yet. */
function SalesFigure({ report, total, currency }: { report?: { status: string }; total?: number; currency: string }) {
  if (total === undefined) return <span className="text-muted">No report</span>;
  return <span className={report?.status === "Draft" ? "text-muted" : undefined}>{formatCurrency(total, currency)}</span>;
}

function ShopAction({ shopId, reportId, date }: { shopId: string; reportId?: string; date: string }) {
  return reportId ? (
    <Link href={`/sales/daily-reports/${reportId}`} className="font-medium text-brand">
      View
    </Link>
  ) : (
    <Link href={`/sales/daily-reports/new?shop=${shopId}&date=${date}`} className="font-medium text-brand">
      Submit report
    </Link>
  );
}

export default function BranchSummaryPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <BranchSummaryPageContent searchParams={searchParams} />
    </Suspense>
  );
}
