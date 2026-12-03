import { FormPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ReportNav } from "@/components/reports/ReportNav";
import { ReportForm } from "@/components/reports/ReportForm";
import { getExpenseCategories, getReport, getReports } from "@/lib/reports/data";
import { canEditReport } from "@/lib/reports";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Edit ${id}` };
}

async function EditDailyReportPageContent({ params }: Props) {
  const { id } = await params;
  const [report, reports, expenseCategories] = await Promise.all([getReport(id), getReports(), getExpenseCategories()]);
  if (!report) notFound();

  // Replace with fetches to /api/businesses/, /api/shops/, /api/me/
  const [businesses, shops, user] = [mockBusinesses, mockShops, mockUser];

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href={`/sales/daily-reports/${report.id}`} className="text-[13px] font-medium text-brand no-underline hover:underline">
          ← Back to {report.id}
        </Link>
        <h1 className="m-0 text-[28px] font-bold">Edit daily report</h1>
      </header>
      <ReportNav pendingReviews={reports.filter((r) => r.status === "Submitted").length} />

      {canEditReport(report) ? (
        <ReportForm
          businesses={businesses}
          shops={shops}
          reports={reports}
          expenseCategories={expenseCategories}
          currentUser={user}
          report={report}
        />
      ) : (
        <Card>
          <p className="m-0 text-sm text-gray-700">
            {report.id} has been reviewed, so it can&apos;t be changed. It stays as the record for that day.
          </p>
          <div className="mt-4">
            <Button href={`/sales/daily-reports/${report.id}`} variant="secondary">
              View report
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}

export default function EditDailyReportPage({ params }: Props) {
  return (
    <Suspense fallback={<FormPageSkeleton label="Loading" />}>
      <EditDailyReportPageContent params={params} />
    </Suspense>
  );
}
