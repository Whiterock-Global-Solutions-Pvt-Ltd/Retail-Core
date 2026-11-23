"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useToday } from "@/lib/utils/use-today";
import { deleteSalesRecord } from "@/lib/sales/actions";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { PAGE_SIZE, addDays, formatDate, formatLKR, formatMonth, salesTotal, todayISO } from "@/lib/mock/data";
import type { PaymentMethod, ReviewState, SalesKind, SalesRecord, SalesStatus } from "@/types/index";
import { MessageSquare } from "lucide-react";
import { useApp } from "@/components";
import { REVIEW_STATES, isCounted, kindOf, reviewOf, waitingOn } from "@/lib/sales";


const TABS = ["Sales records", "By business / shop", "Daily summary", "Monthly summary"] as const;
type Tab = (typeof TABS)[number];

/** The two tabs that list records one by one: bills on "Sales records", daily summaries on "Daily summary". */
const LIST_KIND: Partial<Record<Tab, SalesKind>> = { "Sales records": "Bill", "Daily summary": "Daily summary" };

const RANGES = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
  { label: "All time", days: 0 },
];

/** "mentions" = records where someone mentioned the signed-in user and is waiting on them. */
type ReviewFilter = "" | ReviewState | "mentions";

interface Filters {
  shop: string;
  range: number;
  pay: "" | PaymentMethod;
  status: "" | SalesStatus;
  review: ReviewFilter;
  by: string;
}

const EMPTY_FILTERS: Filters = { shop: "", range: 7, pay: "", status: "", review: "", by: "" };

const REVIEW_OPTIONS: { value: ReviewFilter; label: string }[] = [
  { value: "", label: "All" },
  ...REVIEW_STATES.map((s) => ({ value: s, label: s })),
  { value: "mentions", label: "Mentions me" },
];

/** Filters to start with, e.g. from a notification link like /sales?review=Needs+attention. */
function initialFilters(review?: string): Filters {
  const match = REVIEW_OPTIONS.find((o) => o.value && o.value === review);
  return match ? { ...EMPTY_FILTERS, review: match.value, range: 0 } : EMPTY_FILTERS;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const uniqueSorted = (values: string[]) => Array.from(new Set(values)).sort();

interface SummaryRow {
  key: string;
  label: string;
  records: number;
  cash: number;
  card: number;
  other: number;
  total: number;
}

/** Add up records by key. */
function totalsBy(rows: SalesRecord[], keyOf: (r: SalesRecord) => string, labelOf: (key: string) => string): SummaryRow[] {
  const map = new Map<string, SummaryRow>();
  for (const r of rows) {
    const key = keyOf(r);
    const row = map.get(key) ?? { key, label: labelOf(key), records: 0, cash: 0, card: 0, other: 0, total: 0 };
    row.records += 1;
    row.cash += r.cash;
    row.card += r.card;
    row.other += r.other;
    row.total += salesTotal(r);
    map.set(key, row);
  }
  return Array.from(map.values());
}

function summarise(rows: SalesRecord[], tab: Tab): SummaryRow[] {
  if (tab === "Monthly summary") {
    return totalsBy(rows, (r) => r.date.slice(0, 7), formatMonth).sort((a, b) => b.key.localeCompare(a.key));
  }
  // By business / shop: one row per business/shop, biggest first (the key keeps same-named shops apart)
  return totalsBy(rows, (r) => `${r.biz}|${r.shop}`, (k) => k.split("|")[1]).sort((a, b) => b.total - a.total);
}

function exportCsv(rows: SalesRecord[]) {
  const head = ["Record ID", "Type", "Date", "Business / Shop", "Cash", "Card", "Other", "Total", "Entered by", "Status", "Review", "Reviewed by", "Notes"];
  const lines = [head, ...rows.map((r) => [
    r.id, kindOf(r), r.date, r.shop, r.cash, r.card, r.other, salesTotal(r), r.by, r.status,
    r.status === "Saved" ? reviewOf(r) : "", r.status === "Saved" ? r.reviewedBy ?? "" : "", r.thread?.length ?? 0,
  ])]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `sales-history-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function SalesHistoryTable({
  initialRecords,
  initialReview,
  actions,
}: {
  initialRecords: SalesRecord[];
  /** From ?review= — "Not reviewed", "Reviewed", "Needs attention" or "mentions". */
  initialReview?: string;
  /** Buttons shown at the right end of the tab row, e.g. "Add daily sales". */
  actions?: ReactNode;
}) {
  const [records, setRecords] = useState(initialRecords);
  // Fresh records from the server (e.g. after a new sale + router.refresh()): show them, keep the filters.
  const [lastInitial, setLastInitial] = useState(initialRecords);
  if (lastInitial !== initialRecords) {
    setLastInitial(initialRecords);
    setRecords(initialRecords);
  }
  const { user } = useApp();
  const userId = user.id;
  const [filters, setFilters] = useState<Filters>(() => initialFilters(initialReview));
  // From a review link (e.g. a notification) open the tab that has the matching records, summaries first.
  const [tab, setTab] = useState<Tab>(() => {
    if (!initialReview) return "Sales records";
    const f = initialFilters(initialReview);
    const matches = (kind: SalesKind) =>
      initialRecords.some(
        (r) =>
          kindOf(r) === kind &&
          (f.review === "mentions" ? waitingOn(r, userId) : r.status === "Saved" && reviewOf(r) === f.review),
      );
    return matches("Bill") && !matches("Daily summary") ? "Sales records" : "Daily summary";
  });
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<string | null>(null);
  const today = useToday();

  /** One key per shop, so two shops with the same name in different businesses stay separate. */
const shopKey = (r: { biz: string; shop: string }) => `${r.biz}|${r.shop}`;

  const options = useMemo(
  () => ({
    shop: Array.from(new Map(records.map((r) => [shopKey(r), r.shop])))
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    by: uniqueSorted(records.map((r) => r.by)),
  }),
  [records],
);

  const filtered = useMemo(() => {
    // Until the client knows today's date (prerender/first paint), skip the date-range cutoff.
    const cutoff = filters.range && today ? addDays(today, -(filters.range - 1)) : "";
    return records
      .filter(
        (r) =>
          (!filters.shop || shopKey(r) === filters.shop) &&
          (!filters.status || r.status === filters.status) &&
          (!filters.by || r.by === filters.by) &&
          (!filters.pay || r[filters.pay] > 0) &&
          (!filters.review ||
            (filters.review === "mentions"
              ? waitingOn(r, user.id)
              : r.status === "Saved" && reviewOf(r) === filters.review)) &&
          (!cutoff || r.date >= cutoff),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [records, filters, today, user.id]);

  const listKind = LIST_KIND[tab];
  const isList = listKind !== undefined;
  const isBills = listKind === "Bill";
  // List tabs show one kind of record; the total tabs add up saved daily summaries only.
  const listRows = useMemo(() => (listKind ? filtered.filter((r) => kindOf(r) === listKind) : []), [filtered, listKind]);
  const pages = Math.max(1, Math.ceil(listRows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const pageRows = listRows.slice(start, start + PAGE_SIZE);
  const counted = filtered.filter(isCounted);
  const summary = isList ? [] : summarise(counted, tab);

  const update = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

    const handleDelete = async (r: SalesRecord) => {
    if (!window.confirm(`Delete draft ${r.id}? This can't be undone.`)) return;
    setDeleting(r.id);
    const result = await deleteSalesRecord(r.id);
    setDeleting(null);
    if (result.ok) setRecords((rs) => rs.filter((x) => x.id !== r.id));
    else window.alert(result.error);
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-gray-200">
        <div role="tablist" aria-label="Sales views" className="flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => {
                setTab(t);
                setPage(1);
              }}
              className={`h-11 whitespace-nowrap border-0 border-b-2 bg-transparent px-3.5 text-sm ${
                tab === t ? "border-brand font-semibold text-gray-900" : "border-transparent text-muted hover:text-gray-900"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5 pb-2">
          <button type="button" onClick={() => exportCsv(isList ? listRows : counted)}
            title={isBills ? "Download the bills matching the current filters as CSV" : "Download the daily summaries matching the current filters as CSV"}
            className="h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Export
          </button>
          {actions}
        </div>
      </div>

      <Card>
        {/* Filters */}
        {/* Responsive grid: 1 → 2 → 3 → 4 columns, all in one row on wide screens */}
        <div className="grid grid-cols-1 items-end gap-3 border-b border-gray-200 pb-4 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-[repeat(6,minmax(0,1fr))_auto]">

          <FilterSelect label="Business / Shop" value={filters.shop} onChange={(v) => update("shop", v)}
            options={[{ value: "", label: "All" }, ...options.shop]} />
          <FilterSelect label="Date range" value={String(filters.range)} onChange={(v) => update("range", Number(v))}
            options={RANGES.map((r) => ({ value: String(r.days), label: r.label }))} />
          <FilterSelect label="Payment method" value={filters.pay} onChange={(v) => update("pay", v as Filters["pay"])}
            options={[{ value: "", label: "All" }, { value: "cash", label: "Cash" }, { value: "card", label: "Card" }, { value: "other", label: "Other" }]} />
          <FilterSelect label="Status" value={filters.status} onChange={(v) => update("status", v as Filters["status"])}
            options={[{ value: "", label: "All" }, { value: "Draft", label: "Draft" }, { value: "Saved", label: "Saved" }, { value: "Void", label: "Void" }]} />
          <FilterSelect label="Review" value={filters.review} onChange={(v) => update("review", v as ReviewFilter)}
            options={REVIEW_OPTIONS} />
          <FilterSelect label="Entered by" value={filters.by} onChange={(v) => update("by", v)}
            options={[{ value: "", label: "Anyone" }, ...options.by.map((v) => ({ value: v, label: v }))]} />
          <button type="button" onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}
            className="h-10 justify-self-start whitespace-nowrap border-0 bg-transparent px-1 text-sm font-medium text-brand hover:underline 2xl:px-2">
            Clear filters
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {isList ? (
            <table className="w-full min-w-[820px] border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-muted">
                  <Th>{isBills ? "Bill / date" : "Record / date"}</Th><Th>Business / Shop</Th>
                  {isBills ? (
                    <Th>Paid by</Th>
                  ) : (
                    <><Th right>Cash</Th><Th right>Card</Th><Th right>Other</Th></>
                  )}
                  <Th right>Total sales</Th>
                  <Th>Entered by</Th><Th>Status / review</Th><Th right>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr><td colSpan={isBills ? 7 : 9} className="p-10 text-center text-muted">
                    {isBills ? "No bills match these filters." : "No daily summaries match these filters."}
                  </td></tr>
                ) : (
                  pageRows.map((r) => {
                    const notes = r.thread?.length ?? 0;
                    const isVoid = r.status === "Void";
                    const strike = isVoid ? "line-through decoration-gray-300" : "";
                    return (
                      <tr key={r.id} className={`border-t border-gray-100 tabular-nums hover:bg-gray-50/50 ${isVoid ? "text-muted" : ""}`}>
                        <td className="px-3 py-3">
                          <p className={`font-semibold ${strike}`}>{r.id}</p>
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                            <span className="whitespace-nowrap">{formatDate(r.date)}</span>
                            {notes > 0 && (
                              <span className="inline-flex items-center gap-0.5" title={`${notes} note${notes === 1 ? "" : "s"}`}>
                                <MessageSquare aria-hidden className="h-3 w-3" />
                                {notes}
                                <span className="sr-only"> notes</span>
                              </span>
                            )}
                            {waitingOn(r, user.id) && (
                              <span className="rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-semibold text-amber-800" title="Someone mentioned you">
                                @you
                              </span>
                            )}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-medium">{r.shop}</p>
                        </td>
                        {isBills ? (
                          <td className="px-3 py-3">{r.method ?? "–"}</td>
                        ) : (
                          <>
                            <td className={`px-3 py-3 text-right ${strike}`}>{formatLKR(r.cash)}</td>
                            <td className={`px-3 py-3 text-right ${strike}`}>{formatLKR(r.card)}</td>
                            <td className={`px-3 py-3 text-right ${strike}`}>{formatLKR(r.other)}</td>
                          </>
                        )}
                        <td className={`px-3 py-3 text-right ${strike}`}>
                          <p className="font-semibold">{formatLKR(salesTotal(r))}</p>
                        </td>
                        <td className="px-3 py-3">{r.by}</td>
                        <td className="px-3 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={r.status} />
                            {r.status === "Saved" && <StatusBadge status={reviewOf(r)} />}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right">
                          <IconLink href={`/sales/${r.id}`} label={`View ${r.id}`}><EyeIcon /></IconLink>
                          {!isVoid && (
                            <IconLink href={`/sales/${r.id}/edit`} label={`Edit ${r.id}`}><PencilIcon /></IconLink>
                          )}
                          {r.status === "Draft" && (
                            <button type="button" aria-label={`Delete draft ${r.id}`} onClick={() => handleDelete(r)}
                              disabled={deleting === r.id}
                              className="ml-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40">
                              <TrashIcon />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[800px] border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-muted">
                  <Th>{tab === "By business / shop" ? "Business / Shop" : "Month"}</Th>
                  <Th right>Daily summaries</Th><Th right>Cash</Th><Th right>Card</Th><Th right>Other</Th>
                  <Th right>Total</Th>
                </tr>
              </thead>
              <tbody>
                {summary.length === 0 ? (
                  <tr><td colSpan={6} className="p-10 text-center text-muted">No daily summaries match these filters.</td></tr>
                ) : (
                  summary.map((s) => (
                    <tr key={s.key} className="border-t border-gray-100 tabular-nums">
                      <td className="p-3.5 font-medium">{s.label}</td>
                      <td className="p-3.5 text-right">{s.records}</td>
                      <td className="p-3.5 text-right">{formatLKR(s.cash)}</td>
                      <td className="p-3.5 text-right">{formatLKR(s.card)}</td>
                      <td className="p-3.5 text-right">{formatLKR(s.other)}</td>
                      <td className="p-3.5 text-right font-semibold">{formatLKR(s.total)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-3.5 text-[13px] text-muted">
          <span>
            {isList
              ? listRows.length
                ? `Showing ${start + 1}–${start + pageRows.length} of ${plural(listRows.length, isBills ? "bill" : "daily summary", isBills ? "bills" : "daily summaries")}`
                : isBills ? "No bills" : "No daily summaries"
              : `${plural(summary.length, tab === "By business / shop" ? "business / shop" : "month", tab === "By business / shop" ? "businesses / shops" : "months")} from ${plural(counted.length, "saved daily summary", "saved daily summaries")}`}
            {" · "}
            {isBills
              ? "Bills take products out of stock; sales money comes from daily summaries"
              : "Saved records are changed or voided with a reason, kept in their history"}
          </span>
          {isList && (
            <div className="flex gap-2">
              <PagerButton disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</PagerButton>
              <PagerButton disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</PagerButton>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}

/* ---------- Small local building blocks ---------- */

function FilterSelect({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return <th scope="col" className={`px-3.5 py-3 font-semibold ${right ? "text-right" : ""}`}>{children}</th>;
}

function PagerButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...props}
      className="h-9 rounded-lg border border-gray-300 bg-white px-3.5 text-[13px] text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
      {children}
    </button>
  );
}

function IconLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link href={href} aria-label={label}
      className="ml-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 first:ml-0 hover:bg-gray-50">
      {children}
    </Link>
  );
}

const EyeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
  </svg>
);
const PencilIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
  </svg>
);
const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </svg>
);