"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useToday } from "@/lib/use-today";
import { deleteSalesRecord } from "@/lib/sales-actions";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import type { Status } from "@/types";
import type { PaymentMethod, SalesRecord } from "@/types/index";
import { PAGE_SIZE, addDays, formatDate, formatLKR, formatMonth, salesTotal, todayISO } from "@/lib/mock-data";


const TABS = ["Sales records", "By business", "By shop", "Daily summary", "Monthly summary"] as const;
type Tab = (typeof TABS)[number];

const RANGES = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
  { label: "All time", days: 0 },
];

interface Filters {
  biz: string;
  shop: string;
  range: number;
  pay: "" | PaymentMethod;
  status: "" | Status;
  by: string;
}

const EMPTY_FILTERS: Filters = { biz: "", shop: "", range: 7, pay: "", status: "", by: "" };

const uniqueSorted = (values: string[]) => Array.from(new Set(values)).sort();

interface SummaryRow {
  key: string;
  label: string;
  records: number;
  cash: number;
  card: number;
  other: number;
  total: number;
  refund: number;
  txns: number;
}

function summarise(rows: SalesRecord[], tab: Tab): SummaryRow[] {
  const keyOf = (r: SalesRecord) => {
    switch (tab) {
      case "By business": return r.biz;
      case "By shop": return `${r.biz} – ${r.shop}`;
      case "Daily summary": return r.date;
      default: return r.date.slice(0, 7);
    }
  };
  const labelOf = (key: string) =>
    tab === "Daily summary" ? formatDate(key) : tab === "Monthly summary" ? formatMonth(key) : key;

  const map = new Map<string, SummaryRow>();
  for (const r of rows) {
    const key = keyOf(r);
    const row = map.get(key) ?? { key, label: labelOf(key), records: 0, cash: 0, card: 0, other: 0, total: 0, refund: 0, txns: 0 };
    row.records += 1;
    row.cash += r.cash;
    row.card += r.card;
    row.other += r.other;
    row.total += salesTotal(r);
    row.refund += r.refund;
    row.txns += r.txns;
    map.set(key, row);
  }
  const out = Array.from(map.values());
  return tab === "Daily summary" || tab === "Monthly summary"
    ? out.sort((a, b) => b.key.localeCompare(a.key))
    : out.sort((a, b) => b.total - a.total);
}

function exportCsv(rows: SalesRecord[]) {
  const head = ["Record ID", "Date", "Business", "Shop", "Cash", "Card", "Other", "Total", "Refund", "Txns", "Entered by", "Status"];
  const lines = [head, ...rows.map((r) => [r.id, r.date, r.biz, r.shop, r.cash, r.card, r.other, salesTotal(r), r.refund, r.txns, r.by, r.status])]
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
  actions,
}: {
  initialRecords: SalesRecord[];
  /** Buttons shown at the right end of the tab row, e.g. "Add daily sales". */
  actions?: ReactNode;
}) {
  const [records, setRecords] = useState(initialRecords);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [tab, setTab] = useState<Tab>("Sales records");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<string | null>(null);
  const today = useToday();

  const options = useMemo(
    () => ({
      biz: uniqueSorted(records.map((r) => r.biz)),
      shop: uniqueSorted(records.filter((r) => !filters.biz || r.biz === filters.biz).map((r) => r.shop)),
      by: uniqueSorted(records.map((r) => r.by)),
    }),
    [records, filters.biz],
  );

  const filtered = useMemo(() => {
    // Until the client knows today's date (prerender/first paint), skip the date-range cutoff.
    const cutoff = filters.range && today ? addDays(today, -(filters.range - 1)) : "";
    return records
      .filter(
        (r) =>
          (!filters.biz || r.biz === filters.biz) &&
          (!filters.shop || r.shop === filters.shop) &&
          (!filters.status || r.status === filters.status) &&
          (!filters.by || r.by === filters.by) &&
          (!filters.pay || r[filters.pay] > 0) &&
          (!cutoff || r.date >= cutoff),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [records, filters, today]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  const summary = tab === "Sales records" ? [] : summarise(filtered, tab);

  const update = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value, ...(key === "biz" ? { shop: "" } : {}) }));
    setPage(1);
  };

  const handleDelete = async (r: SalesRecord) => {
    if (r.status === "Approved") {
      window.alert("Approved records can't be deleted. Make a correction with a reason instead.");
      return;
    }
    if (!window.confirm(`Delete ${r.id}? This can't be undone.`)) return;
    setDeleting(r.id);
    try {
      await deleteSalesRecord(r.id);
      setRecords((rs) => rs.filter((x) => x.id !== r.id));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Couldn't delete the record. Try again.");
    } finally {
      setDeleting(null);
    }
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
              onClick={() => setTab(t)}
              className={`h-11 whitespace-nowrap border-0 border-b-2 bg-transparent px-3.5 text-sm ${
                tab === t ? "border-brand font-semibold text-gray-900" : "border-transparent text-muted hover:text-gray-900"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2.5 pb-2">{actions}</div>}
      </div>

      <Card>
        {/* Filters */}
        <div className="-mx-1 flex flex-wrap items-end gap-3 border-b border-gray-200 pb-4">
          <FilterSelect label="Business" value={filters.biz} onChange={(v) => update("biz", v)}
            options={[{ value: "", label: "All" }, ...options.biz.map((v) => ({ value: v, label: v }))]} />
          <FilterSelect label="Shop" value={filters.shop} onChange={(v) => update("shop", v)}
            options={[{ value: "", label: "All" }, ...options.shop.map((v) => ({ value: v, label: v }))]} />
          <FilterSelect label="Date range" value={String(filters.range)} onChange={(v) => update("range", Number(v))}
            options={RANGES.map((r) => ({ value: String(r.days), label: r.label }))} />
          <FilterSelect label="Payment method" value={filters.pay} onChange={(v) => update("pay", v as Filters["pay"])}
            options={[{ value: "", label: "All" }, { value: "cash", label: "Cash" }, { value: "card", label: "Card" }, { value: "other", label: "Other" }]} />
          <FilterSelect label="Approval status" value={filters.status} onChange={(v) => update("status", v as Filters["status"])}
            options={[{ value: "", label: "All" }, { value: "Draft", label: "Draft" }, { value: "Pending", label: "Pending" }, { value: "Approved", label: "Approved" }, { value: "Rejected", label: "Rejected" }]} />
          <FilterSelect label="Entered by" value={filters.by} onChange={(v) => update("by", v)}
            options={[{ value: "", label: "Anyone" }, ...options.by.map((v) => ({ value: v, label: v }))]} />
          <button type="button" onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}
            className="h-10 border-0 bg-transparent px-3.5 text-sm font-medium text-brand hover:underline">
            Clear filters
          </button>
          <button type="button" onClick={() => exportCsv(filtered)}
            className="ml-auto h-10 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Export
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {tab === "Sales records" ? (
            <table className="w-full min-w-[1100px] border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-muted">
                  <Th>Record ID</Th><Th>Date</Th><Th>Business / Shop</Th>
                  <Th right>Cash</Th><Th right>Card</Th><Th right>Other</Th><Th right>Total</Th>
                  <Th right>Refund</Th><Th right>Txns</Th><Th>Entered by</Th><Th>Status</Th><Th right>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr><td colSpan={12} className="p-10 text-center text-muted">No sales records match these filters.</td></tr>
                ) : (
                  pageRows.map((r) => (
                    <tr key={r.id} className="border-t border-gray-100 tabular-nums hover:bg-gray-50/50">
                      <td className="p-3.5 font-semibold">{r.id}</td>
                      <td className="whitespace-nowrap p-3.5">{formatDate(r.date)}</td>
                      <td className="p-3.5">
                        <p className="font-medium">{r.shop}</p>
                        <p className="text-xs text-muted">{r.biz}</p>
                      </td>
                      <td className="p-3.5 text-right">{formatLKR(r.cash)}</td>
                      <td className="p-3.5 text-right">{formatLKR(r.card)}</td>
                      <td className="p-3.5 text-right">{formatLKR(r.other)}</td>
                      <td className="p-3.5 text-right font-semibold">{formatLKR(salesTotal(r))}</td>
                      <td className="p-3.5 text-right text-muted">{formatLKR(r.refund)}</td>
                      <td className="p-3.5 text-right">{formatLKR(r.txns)}</td>
                      <td className="p-3.5">{r.by}</td>
                      <td className="p-3.5"><StatusBadge status={r.status} /></td>
                      <td className="whitespace-nowrap px-3.5 py-2 text-right">
                        <IconLink href={`/sales/${r.id}`} label={`View ${r.id}`}><EyeIcon /></IconLink>
                        {r.status !== "Approved" && (
                          <IconLink href={`/sales/${r.id}/edit`} label={`Edit ${r.id}`}><PencilIcon /></IconLink>
                        )}
                        <button type="button" aria-label={`Delete ${r.id}`} onClick={() => handleDelete(r)}
                          disabled={r.status === "Approved" || deleting === r.id}
                          className="ml-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40">
                          <TrashIcon />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[800px] border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-muted">
                  <Th>{tab === "By business" ? "Business" : tab === "By shop" ? "Shop" : tab === "Daily summary" ? "Date" : "Month"}</Th>
                  <Th right>Records</Th><Th right>Cash</Th><Th right>Card</Th><Th right>Other</Th>
                  <Th right>Total</Th><Th right>Refund</Th><Th right>Net</Th><Th right>Txns</Th>
                </tr>
              </thead>
              <tbody>
                {summary.length === 0 ? (
                  <tr><td colSpan={9} className="p-10 text-center text-muted">No sales records match these filters.</td></tr>
                ) : (
                  summary.map((s) => (
                    <tr key={s.key} className="border-t border-gray-100 tabular-nums">
                      <td className="p-3.5 font-medium">{s.label}</td>
                      <td className="p-3.5 text-right">{s.records}</td>
                      <td className="p-3.5 text-right">{formatLKR(s.cash)}</td>
                      <td className="p-3.5 text-right">{formatLKR(s.card)}</td>
                      <td className="p-3.5 text-right">{formatLKR(s.other)}</td>
                      <td className="p-3.5 text-right font-semibold">{formatLKR(s.total)}</td>
                      <td className="p-3.5 text-right text-muted">{formatLKR(s.refund)}</td>
                      <td className="p-3.5 text-right">{formatLKR(s.total - s.refund)}</td>
                      <td className="p-3.5 text-right">{formatLKR(s.txns)}</td>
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
            {tab === "Sales records"
              ? filtered.length
                ? `Showing ${start + 1}–${start + pageRows.length} of ${filtered.length} records`
                : "No records"
              : `${summary.length} groups from ${filtered.length} records`}
            {" · "}Approved records can only be corrected with a reason
          </span>
          {tab === "Sales records" && (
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
    <label className="flex flex-col gap-1 text-xs font-medium text-muted">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="h-10 min-w-[140px] rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900">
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