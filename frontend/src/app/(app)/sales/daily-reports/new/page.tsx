import { FormPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportNav } from "@/components/reports/ReportNav";
import { ReportForm } from "@/components/reports/ReportForm";
import { getExpenseCategories, getReports } from "@/lib/reports/data";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Submit daily report" };

type Props = { searchParams: Promise<{ shop?: string; date?: string }> };

async function SubmitDailyReportPageContent({ searchParams }: Props) {
  const { shop, date } = await searchParams;
  const [reports, expenseCategories] = await Promise.all([getReports(), getExpenseCategories()]);
  // Replace with fetches to /api/businesses/, /api/shops/, /api/me/
  const [businesses, shops, user] = [mockBusinesses, mockShops, mockUser];

  return (
    <>
      <ReportNav pendingReviews={reports.filter((r) => r.status === "Submitted").length} />
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-[28px] font-bold">Submit daily report</h1>
        <p className="m-0 text-sm text-muted">The shop&apos;s sales and cash count for the day, in one report.</p>
      </header>
      <ReportForm
        // Re-mount when the ?shop= / ?date= link changes so the form picks it up.
        key={`${shop ?? ""}-${date ?? ""}`}
        businesses={businesses}
        shops={shops}
        reports={reports}
        expenseCategories={expenseCategories}
        currentUser={user}
        initialShopId={shop}
        initialDate={date}
      />
    </>
  );
}

export default function SubmitDailyReportPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<FormPageSkeleton label="Loading" />}>
      <SubmitDailyReportPageContent searchParams={searchParams} />
    </Suspense>
  );
}
