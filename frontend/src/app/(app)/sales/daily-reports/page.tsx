import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { ReportNav } from "@/components/reports/ReportNav";
import { ReportTable } from "@/components/reports/ReportTable";
import { getReports } from "@/lib/reports/data";
import { formatSignedLKR, rangeBounds, reportFigures } from "@/lib/reports";
import { todayLocal } from "@/lib/stock";
import { getScope } from "@/lib/scope/server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock/data";

import { Can } from "@/components/providers/AppProvider";
export const metadata: Metadata = { title: "Daily reports" };

async function DailyReportsPageContent() {
  const [allReports, scope] = await Promise.all([getReports(), getScope()]);
  const reports = scopeByShop(allReports, scope, mockShops);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];

  const today = todayLocal();
  const submittedToday = reports.filter((r) => r.date === today && r.status !== "Draft").length;
  const awaiting = reports.filter((r) => r.status === "Submitted").length;
  const [from] = rangeBounds("7", today)!;
  const withDifference = reports
    .filter((r) => r.status !== "Draft" && r.date >= from)
    .map((r) => reportFigures(r).difference)
    .filter((d) => d !== 0);
  const differenceTotal = withDifference.reduce((a, b) => a + b, 0);

  return (
    <>
      <ReportNav pendingReviews={awaiting} actions={<Can area="sales.dailyReports" action="add"><Button href="/sales/daily-reports/new">Submit daily report</Button></Can>} />
      <ReportTable reports={reports} businesses={businesses} shops={shops} />
    </>
  );
}

export default function DailyReportsPage() {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <DailyReportsPageContent />
    </Suspense>
  );
}
