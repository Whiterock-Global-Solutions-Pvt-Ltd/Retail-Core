"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { rowLinkClass, useRowLink } from "@/components/ui/useRowLink";
import { formatDateTime, localDate } from "@/lib/stock";
import { DATE_RANGES, rangeBounds } from "@/lib/reports";
import { AUDIT_ACTIONS, AUDIT_MODULES, AUDIT_PAGE_SIZE } from "@/lib/users";
import {
  EmptyRow,
  FilterSelect,
  HeadRow,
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
  const openRow = useRowLink();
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
    <section className="flex flex-col rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in">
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

      {/* Wide screens: a compact table. Related details are stacked in one cell so it fits without sideways scrolling. */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-sm tabular-nums">
          <thead>
            <HeadRow>
              <Th>When</Th>
              <Th>User</Th>
              <Th>Action</Th>
              <Th>Module / record</Th>
              <Th>Previous → new values</Th>
              <Th className="hidden 2xl:table-cell">IP address</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={6}>
                {filtering ? "No log entries match these filters." : "Nothing logged yet."}
              </EmptyRow>
            ) : (
              slice.map((e) => (
                <tr
                  key={e.id}
                  onClick={(ev) => openRow(ev, `/users/audit/${e.id}`)}
                  className={cn("border-t border-gray-100 align-top transition-colors hover:bg-brand-soft/50", rowLinkClass)}
                >
                  <td className="whitespace-nowrap px-3.5 py-3">
                    <span className="block">{formatDateTime(e.at)}</span>
                    <Link href={`/users/audit/${e.id}`} className="block text-xs text-muted no-underline hover:underline">
                      {e.id}
                    </Link>
                  </td>
                  <td className="px-3.5 py-3">
                    <span className="block whitespace-nowrap font-medium">{e.userName}</span>
                    <span className="block text-xs text-muted">{where(e)}</span>
                  </td>
                  <td className="px-3.5 py-3">
                    <AuditActionBadge action={e.action} />
                  </td>
                  <td className="px-3.5 py-3">
                    <span className="block whitespace-nowrap">{e.module}</span>
                    <span className="block text-xs text-muted">{e.recordId ?? "—"}</span>
                  </td>
                  <td className="w-[34%] px-3.5 py-3 [overflow-wrap:anywhere]">
                    <ChangeSummary entry={e} limit={2} />
                  </td>
                  <td className="hidden whitespace-nowrap px-3.5 py-3 text-gray-700 2xl:table-cell">{e.ip}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Smaller screens: one card per entry. */}
      <ul className="m-0 flex list-none flex-col p-0 lg:hidden">
        {slice.length === 0 ? (
          <li className="p-10 text-center text-sm text-muted">
            {filtering ? "No log entries match these filters." : "Nothing logged yet."}
          </li>
        ) : (
          slice.map((e) => (
            <li
              key={e.id}
              onClick={(ev) => openRow(ev, `/users/audit/${e.id}`)}
              className={cn("flex flex-col gap-2.5 border-t border-gray-100 px-4 py-3.5 text-sm [overflow-wrap:anywhere] first:border-t-0 hover:bg-brand-soft/50", rowLinkClass)}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <AuditActionBadge action={e.action} />
                <span className="font-medium">{e.module}</span>
                {e.recordId && <span className="text-muted">· {e.recordId}</span>}
              </div>
              <ChangeSummary entry={e} limit={2} />
              <p className="m-0 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                <span className="font-medium text-ink-2">{e.userName}</span>
                <span>{where(e)}</span>
                <span className="tabular-nums">{formatDateTime(e.at)}</span>
                <Link href={`/users/audit/${e.id}`} className="text-muted no-underline hover:underline">
                  {e.id}
                </Link>
                <span>IP {e.ip}</span>
              </p>
            </li>
          ))
        )}
      </ul>

      <div className="px-4 pb-3.5">
        <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
        <p className="m-0 mt-2 text-xs text-muted">Audit logs are read-only and cannot be edited or deleted.</p>
      </div>
    </section>
  );
}