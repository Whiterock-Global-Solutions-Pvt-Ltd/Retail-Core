import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { CardField } from "@/components/ui/CardField";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { ReportNav } from "@/components/reports/ReportNav";
import { CashDifference, ReportStatusBadge } from "@/components/reports/ReportBits";
import { EmptyRow, HeadRow, Th } from "@/components/stock/table-parts";
import { getReports } from "@/lib/reports/data";
import { reportFigures } from "@/lib/reports";
import { formatDateTime } from "@/lib/stock";
import { getScope } from "@/lib/scope/server";
import { scopeByShop } from "@/lib/scope";
import { mockShops } from "@/lib/mock/data";
import { currencyOf, formatCurrency } from "@/lib/currency";

const lookup = {
  shopLabel: (shopId: string) => mockShops.find((shop) => shop.id === shopId)?.name ?? shopId,
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-LK", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(`${date}T00:00:00`),
  );

/** A report's money in its shop's currency */
const shopMoney = (shopId: string, amount: number) =>
  formatCurrency(amount, currencyOf(mockShops.find((s) => s.id === shopId)));
const shopCurrency = (shopId: string) => currencyOf(mockShops.find((s) => s.id === shopId));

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
        {/* Wide screens: compact table */}
        <div className="hidden xl:block">
          <table className="w-full border-collapse text-sm">
            <thead>
              <HeadRow>
                <Th>Report / date</Th>
                <Th>Business / Shop</Th>
                <Th right>Total sales</Th>
                <Th right>Cash difference</Th>
                <Th>Submitted</Th>
                <Th right>Action</Th>
              </HeadRow>
            </thead>
            <tbody>
              {waiting.length === 0 ? (
                <EmptyRow colSpan={6}>No reports are waiting for review.</EmptyRow>
              ) : (
                waiting.map((r) => {
                  const f = reportFigures(r);
                  return (
                    <tr key={r.id} className="border-t border-gray-100 align-top tabular-nums">
                      <td className="whitespace-nowrap p-3.5">
                        <p className="m-0 font-semibold">
                          {r.id}
                          {r.review?.decision === "Rejected" && (
                            <span className="ml-2 text-xs font-normal text-muted">resubmitted</span>
                          )}
                        </p>
                        <p className="m-0 text-xs text-muted">{formatDate(r.date)}</p>
                      </td>
                      <td className="p-3.5">
                        <p className="m-0">{lookup.shopLabel(r.shopId)}</p>
                        <p className="m-0 text-xs text-muted">by {r.preparedBy}</p>
                      </td>
                      <td className="whitespace-nowrap p-3.5 text-right">{shopMoney(r.shopId, f.totalSales)}</td>
                      <td className="whitespace-nowrap p-3.5 text-right">
                        <CashDifference value={f.difference} currency={shopCurrency(r.shopId)} />
                      </td>
                      <td className="whitespace-nowrap p-3.5">{r.submittedAt ? formatDateTime(r.submittedAt) : "—"}</td>
                      <td className="p-3.5 text-right">
                        <ReviewLink id={r.id} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Narrower screens: one card per report */}
        <ul className="-mx-5 my-0 flex list-none flex-col p-0 xl:hidden">
          {waiting.length === 0 ? (
            <li className="p-10 text-center text-sm text-muted">No reports are waiting for review.</li>
          ) : (
            waiting.map((r) => {
              const f = reportFigures(r);
              return (
                <li key={r.id} className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 text-sm tabular-nums first:border-t-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <p className="m-0 font-semibold">{lookup.shopLabel(r.shopId)}</p>
                      <p className="m-0 text-xs text-muted">
                        {r.id} · {formatDate(r.date)} · by {r.preparedBy}
                        {r.review?.decision === "Rejected" && " · resubmitted"}
                      </p>
                    </div>
                    <ReviewLink id={r.id} />
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                    <CardField label="Total sales">{shopMoney(r.shopId, f.totalSales)}</CardField>
                    <CardField label="Cash diff.">
                      <CashDifference value={f.difference} currency={shopCurrency(r.shopId)} />
                    </CardField>
                    <CardField label="Submitted">{r.submittedAt ? formatDateTime(r.submittedAt) : "—"}</CardField>
                  </div>
                </li>
              );
            })
          )}
        </ul>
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
                  <Link href={`/sales/daily-reports/${r.id}`} className="font-medium text-gray-900 no-underline hover:underline">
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

function ReviewLink({ id }: { id: string }) {
  return (
    <Link
      href={`/sales/daily-reports/${id}`}
      className="inline-flex h-9 shrink-0 items-center rounded-lg bg-brand px-3.5 text-[13px] font-semibold text-white no-underline hover:opacity-90"
    >
      Review
    </Link>
  );
}

export default function ManagerReviewPage() {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <ManagerReviewPageContent />
    </Suspense>
  );
}
