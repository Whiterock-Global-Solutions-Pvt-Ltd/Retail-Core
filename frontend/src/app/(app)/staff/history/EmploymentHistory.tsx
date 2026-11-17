"use client";

import { useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import {
  Badge,
  Button,
  DataTable,
  FilterBar,
  Pagination,
  StatCard,
  StatGrid,
  useApp,
  type Column,
  type FilterDef,
  type Tone,
} from "@/components";
import { formatDate } from "@/lib/utils";
import { downloadCsv } from "@/lib/csv";
import { inScope } from "@/lib/attendance";
import type { EmploymentEvent, EmploymentEventType, StaffMember } from "@/lib/staff";
import { StaffAvatar } from "../StaffAvatar";

const EVENT_TONE: Record<EmploymentEventType, Tone> = {
  Joined: "success",
  Promotion: "info",
  Transfer: "info",
  "Pay change": "warning",
  "Contract change": "neutral",
  "Status change": "neutral",
  Left: "danger",
};
const EVENT_TYPES = Object.keys(EVENT_TONE) as EmploymentEventType[];
const PAGE_SIZE = 15;
const EMPTY_FILTERS: Record<string, string> = { type: "all", employee: "all", year: "all" };

export function EmploymentHistory({ staff, events }: { staff: StaffMember[]; events: EmploymentEvent[] }) {
  const { businessId, shopId } = useApp();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const byId = new Map(staff.map((s) => [s.id, s]));
  // Scope by the employee's current home branch (top bar)
  const scopedStaff = staff.filter((s) => inScope(s, businessId, shopId));
  const scoped = events.filter((e) => scopedStaff.some((s) => s.id === e.employeeId));
  const years = [...new Set(events.map((e) => e.date.slice(0, 4)))].sort().reverse();

  const q = search.trim().toLowerCase();
  const filtered = scoped.filter(
    (e) =>
      (filters.type === "all" || e.type === filters.type) &&
      (filters.employee === "all" || e.employeeId === filters.employee) &&
      (filters.year === "all" || e.date.startsWith(filters.year)) &&
      (!q || `${byId.get(e.employeeId)?.name} ${e.details} ${e.from ?? ""} ${e.to ?? ""}`.toLowerCase().includes(q)),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const count = (type: EmploymentEventType) => filtered.filter((e) => e.type === type).length;

  const filterDefs: FilterDef[] = [
    { name: "type", label: "Event", options: [{ value: "all", label: "All" }, ...EVENT_TYPES.map((t) => ({ value: t, label: t }))] },
    { name: "employee", label: "Employee", options: [{ value: "all", label: "All" }, ...scopedStaff.map((s) => ({ value: s.id, label: s.name }))] },
    { name: "year", label: "Year", options: [{ value: "all", label: "All" }, ...years.map((y) => ({ value: y, label: y }))] },
  ];

  const columns: Column<EmploymentEvent>[] = [
    { key: "date", header: "Date", cell: (e) => <span className="whitespace-nowrap">{formatDate(e.date)}</span> },
    {
      key: "employee",
      header: "Employee",
      cell: (e) => {
        const s = byId.get(e.employeeId);
        return (
          <Link href={`/staff/${e.employeeId}`} className="flex items-center gap-2.5 hover:underline">
            <StaffAvatar name={s?.name ?? e.employeeId} photoUrl={s?.photoUrl} size="sm" />
            <span className="font-medium">{s?.name ?? e.employeeId}</span>
          </Link>
        );
      },
    },
    { key: "type", header: "Event", cell: (e) => <Badge tone={EVENT_TONE[e.type]}>{e.type}</Badge> },
    { key: "details", header: "Details" },
    {
      key: "change",
      header: "From → To",
      cell: (e) =>
        e.from || e.to ? (
          <span className="whitespace-nowrap text-[13px]">
            <span className="text-muted">{e.from ?? "—"}</span> → <span className="font-medium">{e.to ?? "—"}</span>
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    { key: "by", header: "Recorded by", cell: (e) => e.recordedBy },
  ];

  function exportCsv() {
    downloadCsv("employment-history.csv", [
      ["Date", "Employee ID", "Employee", "Event", "Details", "From", "To", "Recorded by"],
      ...filtered.map((e) => [e.date, e.employeeId, byId.get(e.employeeId)?.name ?? "", e.type, e.details, e.from ?? "", e.to ?? "", e.recordedBy]),
    ]);
  }

  return (
    <>
      <div className="flex justify-end">
        <Button variant="secondary" icon={<Download className="size-4" aria-hidden="true" />} onClick={exportCsv} disabled={filtered.length === 0}>
          Download CSV
        </Button>
      </div>

      <StatGrid>
        <StatCard label="Joined" value={count("Joined")} tone="success" />
        <StatCard label="Left" value={count("Left")} tone={count("Left") ? "danger" : "default"} />
        <StatCard label="Promotions & transfers" value={count("Promotion") + count("Transfer")} />
        <StatCard label="Pay changes" value={count("Pay change")} />
      </StatGrid>

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(e) => e.id}
        minWidth={1050}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by employee or details"
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            filters={filterDefs}
            values={filters}
            onChange={(name, value) => {
              setFilters((f) => ({ ...f, [name]: value }));
              setPage(1);
            }}
            onClear={() => {
              setFilters(EMPTY_FILTERS);
              setSearch("");
              setPage(1);
            }}
          />
        }
        footer={<Pagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} noun="events" onPageChange={setPage} />}
        emptyMessage="No employment history matches these filters."
      />
    </>
  );
}