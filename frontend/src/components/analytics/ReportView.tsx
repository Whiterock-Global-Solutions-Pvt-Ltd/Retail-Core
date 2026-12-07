import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatQty } from "@/lib/stock";
import { STOCK_STATUS_TONE, StockStatusBadge } from "@/components/stock/StockBadge";
import { Badge, STATUS_TONE, type Tone } from "@/components/ui/Badge";
import type { Status } from "@/types";
import type { StockStatus } from "@/types/index";
import type { CellFormat, Report, ReportCell, ReportColumn, ReportRow } from "@/types/index";

const RIGHT: CellFormat[] = ["money", "qty", "hours", "pct", "growth", "signedMoney"];

/** Colours for report statuses that aren't in the system-wide STATUS_TONE. */
const EXTRA_TONE: Record<string, Tone> = {
  "Expiring soon": "warning",
  "In progress": "info",
  Completed: "success",
  Cancelled: "neutral",
  Urgent: "danger",
  Medium: "warning",
  Low: "neutral",
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "short", day: "numeric" }).format(date);
}

/** Whole amounts with the currency sign, e.g. "£185,000". */
function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
}

function Cell({ value, format, currency }: { value: ReportCell; format?: CellFormat; currency: string }) {
  if (value === null || value === undefined || value === "") return <span className="text-muted">—</span>;
  if (typeof value === "string") {
    if (format === "date") return <>{formatDate(value)}</>;
    if (format === "stockStatus" && value in STOCK_STATUS_TONE)
      return <StockStatusBadge status={value as StockStatus} />;
    if (format === "status")
      return <Badge tone={EXTRA_TONE[value] ?? STATUS_TONE[value as Status] ?? "neutral"}>{value}</Badge>;
    return <>{value}</>;
  }
  switch (format) {
    case "money":
      return <>{formatMoney(Math.round(value), currency)}</>;
    case "qty":
      return <>{formatQty(value)}</>;
    case "hours":
      return <>{value.toFixed(1)}</>;
    case "pct":
      return <>{value.toFixed(1)}%</>;
    case "signedMoney":
      return (
        <span
          className={cn(
            "inline-block rounded-md px-1.5 py-0.5 font-semibold",
            value < 0 ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700",
          )}
        >
          {value < 0 ? `−${formatMoney(Math.round(-value), currency)}` : formatMoney(Math.round(value), currency)}
        </span>
      );
    case "growth":
      return (
        <span
          className={cn(
            "inline-block rounded-md px-1.5 py-0.5 font-semibold",
            value < 0 ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700",
          )}
        >
          {value > 0 ? "+" : value < 0 ? "−" : ""}
          {Math.abs(value).toFixed(1)}%
        </span>
      );
    default:
      return <>{value}</>;
  }
}

function Row({
  row,
  columns,
  currency,
  total,
}: {
  row: ReportRow;
  columns: ReportColumn[];
  currency: string;
  total?: boolean;
}) {
  return (
    <tr
      className={cn(
        "tabular-nums",
        total ? "border-t-2 border-line bg-gray-50 font-semibold" : "border-t border-gray-100",
      )}
    >
      {columns.map((c, i) => (
        <td
          key={c.key}
          className={cn("whitespace-nowrap px-3 py-3", RIGHT.includes(c.format ?? "text") && "text-right")}
        >
          {i === 0 && row._href ? (
            <Link href={row._href} className="text-gray-900 no-underline hover:underline">
              <Cell value={row[c.key]} format={c.format} currency={currency} />
            </Link>
          ) : (
            <Cell value={row[c.key]} format={c.format} currency={currency} />
          )}
        </td>
      ))}
    </tr>
  );
}

/** Draws a report: a table with a totals row, or a profit-style statement. */
export function ReportView({ report }: { report: Report }) {
  if (report.kind === "statement") {
    return (
      <section className="rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in p-5">
        <h2 className="m-0 text-lg font-semibold">{report.title}</h2>
        <p className="m-0 mb-3 mt-0.5 text-[13px] text-muted">{report.subtitle}</p>
        <dl className="m-0 max-w-2xl">
          {report.lines.map((l) => (
            <div
              key={l.label}
              className={cn(
                "flex justify-between gap-4 py-2.5 text-sm tabular-nums",
                l.kind === "total"
                  ? "border-t-2 border-line text-base font-bold"
                  : "border-t border-gray-100 first:border-t-0",
              )}
            >
              <dt>{l.label}</dt>
              <dd className={cn("m-0", l.kind === "total" && l.value < 0 && "text-red-700")}>
                {l.kind === "minus" ? "− " : l.value < 0 ? "−" : ""}
                {formatMoney(Math.round(Math.abs(l.value)), report.currency)}
              </dd>
            </div>
          ))}
        </dl>
        <Notes notes={report.notes} />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in p-5">
      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full min-w-[720px] border-collapse text-sm print:min-w-0 print:text-xs">
          <thead>
            <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-muted">
              {report.columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn("px-3 py-3 font-semibold", RIGHT.includes(c.format ?? "text") && "text-right")}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.rows.length === 0 ? (
              <tr>
                <td colSpan={report.columns.length} className="p-10 text-center text-muted">
                  {report.empty}
                </td>
              </tr>
            ) : (
              report.rows.map((row, i) => (
                <Row key={i} row={row} columns={report.columns} currency={report.currency} />
              ))
            )}
            {report.rows.length > 0 && report.totals && (
              <Row row={report.totals} columns={report.columns} currency={report.currency} total />
            )}
          </tbody>
        </table>
      </div>
      {report.summary && (
        <p className="m-0 border-t border-line pt-3 text-[13px] font-medium text-gray-700">{report.summary}</p>
      )}
      <Notes notes={report.notes} />
    </section>
  );
}

function Notes({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 text-xs text-muted">
      {notes.map((n) => (
        <li key={n}>ⓘ {n}</li>
      ))}
    </ul>
  );
}