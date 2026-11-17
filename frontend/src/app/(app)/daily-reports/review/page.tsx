import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { ReportNav } from "@/components/reports/ReportNav";
import { CashDifference, ReportStatusBadge } from "@/components/reports/ReportBits";
import { EmptyRow, HeadRow, Th } from "@/components/stock/table-parts";
import { getReports } from "@/lib/report-data";
import { reportFigures } from "@/lib/reports";
import { formatDateTime } from "@/lib/stock";
import { getScope } from "@/lib/scope-server";
import { scopeByShop } from "@/lib/scope";
import { mockShops } from "@/lib/mock-data";

const lookup = {
  shopLabel: (shopId: string) => mockShops.find((shop) => shop.id === shopId)?.name ?? shopId,
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-LK", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(`${date}T00:00:00`),
  );

const formatLKR = (amount: number) =>
  new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 2 }).format(amount);

export const metadata: Metadata = { title: "Manager review" };

/** Submitted reports waiting for a manager, oldest first, plus the latest decisions. */
async function ManagerReviewPageContent() {
  const reports = scopeByShop(await getReports(), await getScope(), mockShops);

  const waiting = reports
    .filter((r) => r.status === "Submitted")
    .sort((a, b) => a.date.localeCompare(b.date) || (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  const decided = reports
    .filter((r) => r.review && r.status !== "Submitted")
    .sort((a, b) => b.review!.at.localeCompare(a.review!.at))
    .slice(0, 8);

  return (
    <>
      <PageHeader eyebrow="Daily Reports" title="Manager review" />
      <ReportNav pendingReviews={waiting.length} />

      <Card>
        <CardHeader
          title="Waiting for review"
          description={
            waiting.length
              ? `${waiting.length} report${waiting.length === 1 ? "" : "s"}, oldest first`
              : "Nothing to review — all caught up"
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <HeadRow>
                <Th>Report</Th>
                <Th>Date</Th>
                <Th>Business / Shop</Th>
                <Th>Prepared by</Th>
                <Th right>Total sales</Th>
                <Th right>Cash difference</Th>
                <Th>Submitted</Th>
                <Th right>Action</Th>
              </HeadRow>
            </thead>
            <tbody>
              {waiting.length === 0 ? (
                <EmptyRow colSpan={8}>No reports are waiting for review.</EmptyRow>
              ) : (
                waiting.map((r) => {
                  const f = reportFigures(r);
                  return (
                    <tr key={r.id} className="border-t border-gray-100 tabular-nums">
                      <td className="whitespace-nowrap p-3.5 font-semibold">
                        {r.id}
                        {r.review?.decision === "Rejected" && (
                          <span className="ml-2 text-xs font-normal text-muted">resubmitted</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap p-3.5">{formatDate(r.date)}</td>
                      <td className="p-3.5">{lookup.shopLabel(r.shopId)}</td>
                      <td className="p-3.5">{r.preparedBy}</td>
                      <td className="p-3.5 text-right">{formatLKR(f.totalSales)}</td>
                      <td className="p-3.5 text-right">
                        <CashDifference value={f.difference} />
                      </td>
                      <td className="whitespace-nowrap p-3.5">{r.submittedAt ? formatDateTime(r.submittedAt) : "—"}</td>
                      <td className="p-3.5 text-right">
                        <Link
                          href={`/daily-reports/${r.id}`}
                          className="inline-flex h-9 items-center rounded-lg bg-brand px-3.5 text-[13px] font-semibold text-white no-underline hover:opacity-90"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader title="Recent decisions" />
        {decided.length === 0 ? (
          <p className="m-0 text-sm text-muted">No reports reviewed yet.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {decided.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 py-3 first:border-t-0">
                <div className="min-w-0">
                  <Link href={`/daily-reports/${r.id}`} className="font-medium text-gray-900 no-underline hover:underline">
                    {r.id} · {lookup.shopLabel(r.shopId)} · {formatDate(r.date)}
                  </Link>
                  {r.review!.comment && <p className="m-0 mt-0.5 truncate text-[13px] text-muted">{r.review!.comment}</p>}
                </div>
                <div className="flex items-center gap-3 text-[13px] text-muted">
                  <span>
                    {r.review!.by} · {formatDateTime(r.review!.at)}
                  </span>
                  <ReportStatusBadge status={r.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default function ManagerReviewPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <ManagerReviewPageContent />
    </Suspense>
  );
}
