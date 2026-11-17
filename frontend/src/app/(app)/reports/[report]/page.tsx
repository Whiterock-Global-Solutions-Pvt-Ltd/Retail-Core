import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReportFilterBar } from "@/components/analytics/ReportFilterBar";
import { ReportList } from "@/components/analytics/ReportList";
import { ReportView } from "@/components/analytics/ReportView";
import { REPORTS, buildReport, filtersToQuery, isReportKey, parseFilters } from "@/lib/analytics";
import { getSalesRecords } from "@/lib/sales-data";
import { getReports } from "@/lib/report-data";
import { getProducts } from "@/lib/stock-data";
import { CATEGORIES } from "@/lib/stock";
import { getScope } from "@/lib/scope-server";
import { scopeBusinesses, scopeByShop, scopeSales, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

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
  const [allSales, allReports, allProducts, scope] = await Promise.all([getSalesRecords(), getReports(), getProducts(), getScope()]);
  // Only the business / shop chosen in the top bar.
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];
  const sales = scopeSales(allSales, scope, mockShops, mockBusinesses);
  const reports = scopeByShop(allReports, scope, mockShops);
  const products = scopeByShop(allProducts, scope, mockShops);

  // Sales records carry shop and business names; the reports match on shop id.
  const bizName = new Map(mockBusinesses.map((b) => [b.id, b.name]));
  const shopIdOf = (sale: (typeof sales)[number]) =>
    mockShops.find((s) => s.name === sale.shop && bizName.get(s.businessId) === sale.biz)?.id ?? "";

  const reportSales: Parameters<typeof buildReport>[2]["sales"] = sales.map((sale) => ({
    ...sale,
    shopId: shopIdOf(sale),
    draft: false,
  }));
  const report = buildReport(key, filters, { sales: reportSales, reports, products, businesses, shops });
  const categories = Array.from(new Set([...CATEGORIES, ...products.map((p) => p.category)])).sort();
  const months = Array.from(new Set([...sales.map((s) => s.date.slice(0, 7)), filters.month]))
    .sort()
    .reverse();

  return (
    <>
      <PageHeader eyebrow="Reports" title="Reports" />

      <div className="grid items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_300px]">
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
        <ReportList current={key} query={filtersToQuery(filters)} />
      </div>
    </>
  );
}

export default function ReportPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading report…</p>}>
      <ReportPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
