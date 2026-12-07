import { DetailPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ReportNav } from "@/components/reports/ReportNav";
import { CashDifference, ReportStatusBadge } from "@/components/reports/ReportBits";
import { DeleteReportButton, ReviewPanel } from "@/components/reports/ReportActions";
import { getReport, getReports } from "@/lib/reports/data";
import {
  EXTRA_GROUPS,
  NOTE_FIELDS,
  canDeleteReport,
  canEditReport,
  emptyExtras,
  formatTime,
  reportExpenseLines,
  reportFigures,
} from "@/lib/reports";
import { formatDateTime } from "@/lib/stock";
import { currencyOf, formatCurrency } from "@/lib/currency";
import { mockShops } from "@/lib/mock/data";

import { Can } from "@/components/providers/AppProvider";
import { DocumentPanel } from "@/components/documents/DocumentPanel";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Daily report ${id}` };
}

async function DailyReportPageContent({ params }: Props) {
  const { id } = await params;
  const [report, reports] = await Promise.all([getReport(id), getReports()]);
  if (!report) notFound();

  const f = reportFigures(report);
  const notes = NOTE_FIELDS.filter((n) => report.notes[n.key]);
  const currency = currencyOf(mockShops.find((s) => s.id === report.shopId));
  const money = (n: number) => formatCurrency(n, currency);
  const extras = report.extras ?? emptyExtras();
  const expenseLines = reportExpenseLines(report);


  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link href="/sales/daily-reports" className="text-[13px] font-medium text-brand no-underline hover:underline">
            ← Back to daily reports
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="m-0 text-[28px] font-bold">{report.id}</h1>
            <ReportStatusBadge status={report.status} />
          </div>
          <p className="m-0 text-sm text-muted">
            {report.shopId} · {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${report.date}T00:00:00Z`))} · prepared by {report.preparedBy}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {canEditReport(report) && (
            <Can area="sales.dailyReports" action="edit">
              <Button href={`/sales/daily-reports/${report.id}/edit`}>{report.status === "Rejected" ? "Fix and resubmit" : "Edit"}</Button>
            </Can>
          )}
          {canDeleteReport(report) && (
            <Can area="sales.dailyReports" action="delete">
              <DeleteReportButton id={report.id} status={report.status} variant="button" redirectTo="/sales/daily-reports" />
            </Can>
          )}
        </div>
      </header>
      <ReportNav pendingReviews={reports.filter((r) => r.status === "Submitted").length} />

      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader
            title="Sales & cash"
            description="The shop's sales and cash count for the day"
          />
          <table className="w-full border-collapse text-sm tabular-nums">
            <tbody>
              <Line label="Opening cash balance" value={money(report.openingCash)} />
              <Line label="Cash sales" value={money(report.cashSales)} />
              <Line label="Card sales" value={money(report.cardSales)} />
              <Line label="Other payment sales" value={money(report.otherSales)} />
              <Line label="Total sales" value={money(f.totalSales)} strong />
              <Line label="Cash expenses paid out" value={`− ${money(report.expenses)}`} />
              <Line label="Expected cash balance" value={money(f.expectedCash)} hint="Opening + cash sales − expenses" />
              <Line label="Closing cash balance (counted)" value={money(report.closingCash)} strong />
              <tr className="border-t border-line">
                <td className="py-3 font-semibold">Cash difference</td>
                <td className="py-3 text-right">
                  <CashDifference value={f.difference} currency={currency} className="text-base" />
                </td>
              </tr>
            </tbody>
          </table>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Manager review" />
            {report.status === "Submitted" ? (
              <>
                {report.review?.decision === "Rejected" && (
                  <p className="m-0 mb-3 rounded-lg bg-gray-50 px-3 py-2 text-[13px] text-gray-700">
                    Resubmitted after rejection: “{report.review.comment}”
                  </p>
                )}
                <Can area="sales.review" action="approve"><ReviewPanel id={report.id} /></Can>
              </>
            ) : report.review ? (
              <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
                <Detail label="Decision" value={report.review.decision} />
                <Detail label="Reviewed by" value={report.review.by} />
                <Detail label="Review date" value={formatDateTime(report.review.at)} />
                {report.review.comment && <p className="m-0 mt-1 whitespace-pre-wrap text-gray-700">{report.review.comment}</p>}
              </dl>
            ) : (
              <p className="m-0 text-[13px] text-muted">A manager reviews the report once it&apos;s submitted.</p>
            )}
          </Card>

          <Card>
            <CardHeader title="Record info" />
            <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
              <Detail label="Prepared by" value={report.preparedBy} />
              <Detail label="Created" value={formatDateTime(report.createdAt)} />
              <Detail label="Submitted" value={report.submittedAt ? formatDateTime(report.submittedAt) : "Not yet"} />
            </dl>
          </Card>

          <Card>
            <CardHeader title="Attachments" />
            <DocumentPanel
              owner="dailyReport"
              ownerId={report.id}
              documents={report.documentNames.map((name) => ({ name }))}
              emptyHint="Cash count photo, receipts for paid-outs."
            />
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader title="Daily sheet" description="Trading hours, till activity, bill payments and cash expenses" />
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-4">
          <dl className="m-0 flex flex-col gap-2 text-[13px]">
            <div className="font-semibold">Trading hours</div>
            <Detail label="Opening" value={formatTime(extras.openingTime)} />
            <Detail label="Closing" value={formatTime(extras.closingTime)} />
          </dl>
          {EXTRA_GROUPS.map((g) => (
            <dl key={g.title} className="m-0 flex flex-col gap-2 text-[13px] tabular-nums">
              <div className="font-semibold">{g.title}</div>
              {g.fields.map((f) => (
                <Detail key={f.key} label={f.label} value={f.kind === "count" ? String(extras[f.key]) : money(extras[f.key])} />
              ))}
            </dl>
          ))}
          <dl className="m-0 flex flex-col gap-2 text-[13px] tabular-nums">
            <div className="font-semibold">Cash expenses</div>
            {expenseLines.length === 0 ? (
              <p className="m-0 text-muted">None</p>
            ) : (
              expenseLines.map((l) => <Detail key={l.name} label={l.name} value={money(l.amount)} />)
            )}
          </dl>
        </div>
      </Card>

      <Card>
        <CardHeader title="Operational notes" />
        {notes.length === 0 ? (
          <p className="m-0 text-sm text-muted">No notes for this day.</p>
        ) : (
          <dl className="m-0 grid gap-4 md:grid-cols-2">
            {notes.map((n) => (
              <div key={n.key}>
                <dt className="text-[13px] font-semibold">{n.label}</dt>
                <dd className="m-0 mt-1 whitespace-pre-wrap text-sm text-gray-700">{report.notes[n.key]}</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>
    </>
  );
}

function Line({ label, value, hint, strong }: { label: string; value: string; hint?: string; strong?: boolean }) {
  return (
    <tr className="border-t border-gray-100 first:border-t-0">
      <td className={`py-2.5 ${strong ? "font-semibold" : ""}`}>
        {label}
        {hint && <span className="block text-xs font-normal text-muted">{hint}</span>}
      </td>
      <td className={`py-2.5 text-right ${strong ? "font-semibold" : ""}`}>{value}</td>
    </tr>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 text-right font-medium">{value}</dd>
    </div>
  );
}

export default function DailyReportPage({ params }: Props) {
  return (
    <Suspense fallback={<DetailPageSkeleton label="Loading" />}>
      <DailyReportPageContent params={params} />
    </Suspense>
  );
}
