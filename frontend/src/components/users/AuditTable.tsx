"use client";

import { useMemo, useState } from "react";
import { formatDateTime, localDate } from "@/lib/stock";
import { DATE_RANGES, rangeBounds } from "@/lib/reports";
import { AUDIT_ACTIONS, AUDIT_MODULES, AUDIT_PAGE_SIZE } from "@/lib/users";
import {
  EmptyRow,
  EyeIcon,
  FilterSelect,
  HeadRow,
  IconLink,
  Pager,
  SearchInput,
  Th,
  paginate,
} from "@/components/stock/table-parts";
import { AuditActionBadge, ChangeSummary } from "./UserBits";
import type { Business, Shop } from "@/types";
import type { AuditEntry } from "@/types/users";

/** The audit log. Read-only: there are no edit or delete buttons, by design. */
export function AuditTable({
  entries,
  businesses,
  shops,
}: {
  entries: AuditEntry[];
  businesses: Business[];
  shops: Shop[];
}) {
  const [query, setQuery] = useState("");
  const [user, setUser] = useState("");
  const [module, setModule] = useState("");
  const [action, setAction] = useState("");
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);

  const people = useMemo(
    () =>
      Array.from(new Map(entries.map((e) => [e.userId, e.userName])).entries()).sort((a, b) =>
        a[1].localeCompare(b[1]),
      ),
    [entries],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const bounds = rangeBounds(range);
    return entries.filter((e) => {
      const day = localDate(e.at);
      return (
        (!q || (e.recordId ?? "").toLowerCase().includes(q) || e.id.toLowerCase().includes(q)) &&
        (!user || e.userId === user) &&
        (!module || e.module === module) &&
        (!action || e.action === action) &&
        (!bounds || (day >= bounds[0] && day <= bounds[1]))
      );
    });
  }, [entries, query, user, module, action, range]);

  const { slice, pages, current, summary } = paginate(filtered, page, AUDIT_PAGE_SIZE, "log entries");
  const filtering = query || user || module || action || range !== "all";
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };
  const where = (e: AuditEntry) =>
    e.shopId
      ? shops.find((shop) => shop.id === e.shopId)?.name ?? e.shopId
      : e.businessId
        ? businesses.find((business) => business.id === e.businessId)?.name ?? e.businessId
        : "All";

  return (
    <section className="flex flex-col rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
        <SearchInput value={query} onChange={(v) => reset(() => setQuery(v))} placeholder="Search record or log ID" />
        <FilterSelect
          label="User"
          value={user}
          onChange={(v) => reset(() => setUser(v))}
          options={[{ value: "", label: "All users" }, ...people.map(([id, name]) => ({ value: id, label: name }))]}
        />
        <FilterSelect
          label="Module"
          value={module}
          onChange={(v) => reset(() => setModule(v))}
          options={[{ value: "", label: "All" }, ...AUDIT_MODULES.map((m) => ({ value: m, label: m }))]}
        />
        <FilterSelect
          label="Action"
          value={action}
          onChange={(v) => reset(() => setAction(v))}
          options={[{ value: "", label: "All" }, ...AUDIT_ACTIONS.map((a) => ({ value: a, label: a }))]}
        />
        <FilterSelect
          label="Date range"
          value={range}
          onChange={(v) => reset(() => setRange(v))}
          options={DATE_RANGES}
        />
        {filtering && (
          <button
            type="button"
            onClick={() =>
              reset(() => {
                setQuery("");
                setUser("");
                setModule("");
                setAction("");
                setRange("all");
              })
            }
            className="h-10 border-0 bg-transparent px-3 text-sm font-medium text-brand"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1080px] border-collapse text-sm tabular-nums">
          <thead>
            <HeadRow>
              <Th>Log ID</Th>
              <Th>Date &amp; time</Th>
              <Th>User</Th>
              <Th>Business / Shop</Th>
              <Th>Module</Th>
              <Th>Action</Th>
              <Th>Record ID</Th>
              <Th>Previous → new values</Th>
              <Th>IP address</Th>
              <Th right>Actions</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={10}>
                {filtering ? "No log entries match these filters." : "Nothing logged yet."}
              </EmptyRow>
            ) : (
              slice.map((e) => (
                <tr key={e.id} className="border-t border-gray-100 align-top">
                  <td className="whitespace-nowrap px-3.5 py-3">{e.id}</td>
                  <td className="whitespace-nowrap px-3.5 py-3">{formatDateTime(e.at)}</td>
                  <td className="whitespace-nowrap px-3.5 py-3">{e.userName}</td>
                  <td className="px-3.5 py-3">{where(e)}</td>
                  <td className="whitespace-nowrap px-3.5 py-3">{e.module}</td>
                  <td className="px-3.5 py-3">
                    <AuditActionBadge action={e.action} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3">
                    {e.recordId ?? <span className="text-muted">—</span>}
                  </td>
                  <td className="min-w-[220px] max-w-[320px] px-3.5 py-3">
                    <ChangeSummary entry={e} limit={2} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-gray-700">{e.ip}</td>
                  <td className="px-3.5 py-2 text-right">
                    <IconLink href={`/users/audit/${e.id}`} label={`View ${e.id}`}>
                      <EyeIcon />
                    </IconLink>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 pb-3.5">
        <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
        <p className="m-0 mt-2 text-xs text-muted">Audit logs are read-only and cannot be edited or deleted.</p>
      </div>
    </section>
  );
}