import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ReportNav } from "@/components/reports/ReportNav";
import { ReportForm } from "@/components/reports/ReportForm";
import { getReports } from "@/lib/report-data";
import { getSalesRecords } from "@/lib/sales-data";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Submit daily report" };

type Props = { searchParams: Promise<{ shop?: string; date?: string }> };

async function SubmitDailyReportPageContent({ searchParams }: Props) {
  const { shop, date } = await searchParams;
  const [reports, sales] = await Promise.all([getReports(), getSalesRecords()]);
  // Replace with fetches to /api/businesses/, /api/shops/, /api/me/
  const [businesses, shops, user] = [mockBusinesses, mockShops, mockUser];

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href="/daily-reports" className="text-[13px] font-medium text-brand no-underline hover:underline">
          ← Back to daily reports
        </Link>
        <h1 className="m-0 text-[28px] font-bold">Submit daily report</h1>
      </header>
      <ReportNav pendingReviews={reports.filter((r) => r.status === "Submitted").length} />
      <ReportForm
        // Re-mount when the ?shop= / ?date= link changes so the form picks it up.
        key={`${shop ?? ""}-${date ?? ""}`}
        businesses={businesses}
        shops={shops}
        reports={reports}
        sales={sales}
        currentUser={user}
        initialShopId={shop}
        initialDate={date}
      />
    </>
  );
}

export default function SubmitDailyReportPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <SubmitDailyReportPageContent searchParams={searchParams} />
    </Suspense>
  );
}
