import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReportFilterBar } from "@/components/analytics/ReportFilterBar";
import { ReportView } from "@/components/analytics/ReportView";
import { REPORTS, buildReport, isReportKey, parseFilters } from "@/lib/analytics";
import { getReports } from "@/lib/reports/data";
import { getProducts } from "@/lib/stock/data";
import { CATEGORIES } from "@/lib/stock";
import { getScope } from "@/lib/scope/server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { isCountedReport } from "@/lib/reports";
import { mockBusinesses, mockShops } from "@/lib/mock/data";

type Props = {
  params: Promise<{ report: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { report } = await params;
  return { title: REPORTS.find((r) => r.key === report)?.title ?? "Reports" };
}

async function ReportPageContent({ params, searchParams }: Props) {
  await connection(); // render per request; filters default to today's date (Cache Components)
  const { report: key } = await params;
  if (!isReportKey(key)) notFound();
  const meta = REPORTS.find((r) => r.key === key)!;
  const filters = parseFilters(await searchParams);

  // Replace with fetches to your Django API (sales, daily reports, products, businesses, shops).
  // For large data, move the totals into Django and return the finished report instead.
  const [allReports, allProducts, scope] = await Promise.all([getReports(), getProducts(), getScope()]);
  // Only the business / shop chosen in the top bar.
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];
  const reports = scopeByShop(allReports, scope, mockShops);
  const products = scopeByShop(allProducts, scope, mockShops);

  // The day's sales come from the shops' daily reports (one per shop per day; drafts don't count).
  const reportSales: Parameters<typeof buildReport>[2]["sales"] = reports.filter(isCountedReport).map((r) => ({
    id: r.id,
    shopId: r.shopId,
    date: r.date,
    draft: false,
    status: "Saved",
    cash: r.cashSales,
    card: r.cardSales,
    other: r.otherSales,
  }));
  const report = buildReport(key, filters, { sales: reportSales, reports, products, businesses, shops });
  const categories = Array.from(new Set([...CATEGORIES, ...products.map((p) => p.category)])).sort();
  const months = Array.from(new Set([...reportSales.map((s) => s.date.slice(0, 7)), filters.month]))
    .sort()
    .reverse();

  return (
    <>
      {/* The report is picked from the "Report" dropdown in the filter bar */}
      <div className="flex min-w-0 flex-col gap-5">
          <ReportFilterBar
            reportKey={key}
            title={`${meta.letter}. ${meta.title}`}
            subtitle={report.subtitle}
            filters={filters}
            uses={meta.filters}
            businesses={businesses}
            shops={shops}
            categories={categories}
            months={months}
            report={report}
          />
          <ReportView report={report} />
      </div>
    </>
  );
}

export default function ReportPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading report" />}>
      <ReportPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
