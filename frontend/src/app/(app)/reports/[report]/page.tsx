import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ReportFilterBar } from "@/components/analytics/ReportFilterBar";
import { ReportView } from "@/components/analytics/ReportView";
import { NoPermission } from "@/components/users/NoPermission";
import { REPORTS, TILL_EXPENSES, buildReport, isReportKey, parseFilters, type ReportData } from "@/lib/analytics";
import { getReports } from "@/lib/reports/data";
import { getProducts } from "@/lib/stock/data";
import { getExpenseCategories, getExpenses } from "@/lib/expenses/data";
import { getAllPurchases, getSuppliers } from "@/lib/suppliers/data";
import { getAttendance, getEmployees } from "@/lib/attendance/data";
import { getMaintenanceRequests, getPropertyLicences } from "@/lib/property/data";
import { CATEGORIES } from "@/lib/stock";
import { getScope } from "@/lib/scope/server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { isCountedReport } from "@/lib/reports";
import { todayLocal } from "@/lib/utils/dates";
import { can } from "@/lib/users";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";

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

  // Replace mockUser with the user from your auth session; Django checks this too.
  const allowed = REPORTS.filter((r) => !r.permission || can(mockUser, r.permission)).map((r) => r.key);
  if (!can(mockUser, "reports.view")) return <NoPermission what="see reports" />;
  if (!allowed.includes(key)) return <NoPermission what={`see the ${meta.title.toLowerCase()}`} />;

  const filters = parseFilters(await searchParams);
  const today = todayLocal();

  // Replace with fetches to your Django API. For large data, move the totals into Django
  // and return the finished report instead.
  const [
    allReports,
    allProducts,
    allExpenses,
    expenseCategories,
    allPurchases,
    suppliers,
    allAttendance,
    employees,
    allMaintenance,
    allLicences,
    scope,
  ] = await Promise.all([
    getReports(),
    getProducts(),
    getExpenses(),
    getExpenseCategories(),
    getAllPurchases(),
    getSuppliers(),
    getAttendance(),
    getEmployees(),
    getMaintenanceRequests(),
    getPropertyLicences(),
    getScope(),
  ]);

  // Only the business / shop chosen in the top bar.
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];
  const reports = scopeByShop(allReports, scope, mockShops);
  const products = scopeByShop(allProducts, scope, mockShops);
  // Older purchase orders store only the shop's name
  const purchases = allPurchases.map((p) => ({
    ...p,
    shopId: p.shopId ?? mockShops.find((s) => s.name === p.shop)?.id ?? "",
  }));

  // The day's sales come from the shops' daily reports (one per shop per day; drafts don't count).
  const sales: ReportData["sales"] = reports.filter(isCountedReport).map((r) => ({
    id: r.id,
    shopId: r.shopId,
    date: r.date,
    draft: false,
    status: "Saved",
    cash: r.cashSales,
    card: r.cardSales,
    other: r.otherSales,
  }));
  const report = buildReport(key, filters, {
    sales,
    reports,
    products,
    businesses,
    shops,
    expenses: scopeByShop(allExpenses, scope, mockShops),
    purchases: scopeByShop(purchases, scope, mockShops),
    suppliers,
    attendance: scopeByShop(allAttendance, scope, mockShops),
    employees,
    maintenance: scopeByShop(allMaintenance, scope, mockShops),
    licences: scopeByShop(allLicences, scope, mockShops),
    today,
  });
  const categories = Array.from(new Set([...CATEGORIES, ...products.map((p) => p.category)])).sort();
  const expenseCategoryNames = Array.from(
    new Set([...expenseCategories.map((c) => c.name), ...allExpenses.map((e) => e.category)]),
  ).sort((a, b) => a.localeCompare(b));
  const months = Array.from(new Set([...sales.map((s) => s.date.slice(0, 7)), filters.month]))
    .sort()
    .reverse();

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* The report is picked from the "Report" dropdown in the filter bar */}
      <ReportFilterBar
        reportKey={key}
        title={`${meta.letter}. ${meta.title}`}
        subtitle={report.subtitle}
        filters={filters}
        uses={meta.filters}
        businesses={businesses}
        shops={shops}
        categories={categories}
        expenseCategories={[...expenseCategoryNames, TILL_EXPENSES]}
        months={months}
        report={report}
        allowed={allowed}
      />
      <ReportView report={report} />
    </div>
  );
}

export default function ReportPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading report" />}>
      <ReportPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
