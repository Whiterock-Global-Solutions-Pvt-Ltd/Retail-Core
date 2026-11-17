"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardHeader,
  CellStack,
  DataTable,
  FilterBar,
  Pagination,
  StatCard,
  StatGrid,
  StatusBadge,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { formatCurrency } from "@/lib/utils";
import { formatDay, monthLabel } from "@/lib/dates";
import {
  ATTENDANCE_RULES,
  buildOvertime,
  formatDuration,
  inScope,
  type AttendanceRecord,
  type Employee,
  type OvertimeRow,
} from "@/lib/attendance";

const PAGE_SIZE = 15;
const EMPTY_FILTERS: Record<string, string> = { month: "all", employee: "all", approval: "all" };

export function OvertimeList({ employees, records }: { employees: Employee[]; records: AttendanceRecord[] }) {
  const { businessId, shopId, businesses, shops } = useApp();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  // Overtime is worked out from attendance, using the rules in lib/attendance.ts
  const all = useMemo(() => buildOvertime(records, employees), [records, employees]);
  const scoped = all.filter((r) => inScope(r, businessId, shopId));
  const months = [...new Set(all.map((r) => r.date.slice(0, 7)))].sort().reverse();

  const filtered = scoped.filter(
    (r) =>
      (filters.month === "all" || r.date.startsWith(filters.month)) &&
      (filters.employee === "all" || r.employee.id === filters.employee) &&
      (filters.approval === "all" || r.approval === filters.approval) &&
      (!search.trim() || `${r.id} ${r.employee.name} ${r.employee.shareCode}`.toLowerCase().includes(search.trim().toLowerCase())),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const approved = filtered.filter((r) => r.approval === "Approved");
  const pending = filtered.filter((r) => r.approval === "Pending");
  const sumMinutes = (rows: OvertimeRow[]) => rows.reduce((s, r) => s + r.overtimeMinutes, 0);
  const sumAmount = (rows: OvertimeRow[]) => rows.reduce((s, r) => s + r.amount, 0);

  const filterDefs: FilterDef[] = [
    { name: "month", label: "Month", options: [{ value: "all", label: "All" }, ...months.map((m) => ({ value: m, label: monthLabel(m) }))] },
    {
      name: "employee",
      label: "Employee",
      options: [{ value: "all", label: "All" }, ...employees.filter((e) => inScope(e, businessId, shopId)).map((e) => ({ value: e.id, label: e.name }))],
    },
    { name: "approval", label: "Approval", options: ["all", "Pending", "Approved", "Rejected"].map((v) => ({ value: v, label: v === "all" ? "All" : v })) },
  ];

  const columns: Column<OvertimeRow>[] = [
    { key: "id", header: "Overtime ID", className: "whitespace-nowrap font-semibold" },
    { key: "employee", header: "Employee", cell: (r) => <CellStack primary={r.employee.name} secondary={r.employee.shareCode} /> },
    {
      key: "shop",
      header: "Business / Shop",
      cell: (r) => (
        <CellStack primary={shops.find((s) => s.id === r.shopId)?.name ?? ""} secondary={businesses.find((b) => b.id === r.businessId)?.name} />
      ),
    },
    { key: "date", header: "Overtime date", cell: (r) => <span className="whitespace-nowrap">{formatDay(r.date)}</span> },
    { key: "normal", header: "Normal hours", align: "right", cell: (r) => formatDuration(r.normalMinutes) },
    { key: "overtime", header: "Overtime hours", align: "right", cell: (r) => <span className="font-semibold">{formatDuration(r.overtimeMinutes)}</span> },
    { key: "rate", header: "Overtime rate", align: "right", cell: (r) => <span className="whitespace-nowrap">{formatCurrency(r.rate)}/h</span> },
    { key: "amount", header: "Overtime amount", align: "right", cell: (r) => <span className="whitespace-nowrap font-semibold">{formatCurrency(r.amount)}</span> },
    { key: "notes", header: "Notes", cell: (r) => <span className="text-xs text-muted">{r.notes ?? ""}</span> },
    { key: "approval", header: "Approval", cell: (r) => <StatusBadge status={r.approval} /> },
  ];

  return (
    <>
      <StatGrid>
        <StatCard label="Overtime hours" value={formatDuration(sumMinutes(filtered.filter((r) => r.approval !== "Rejected")))} hint={`${filtered.length} entries`} />
        <StatCard label="Approved overtime pay" value={formatCurrency(sumAmount(approved))} tone="success" />
        <StatCard label="Waiting for approval" value={formatCurrency(sumAmount(pending))} tone={pending.length ? "warning" : "default"} hint={`${pending.length} entries`} />
        <StatCard label="Staff with overtime" value={new Set(filtered.map((r) => r.employee.id)).size} />
      </StatGrid>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <DataTable
          columns={columns}
          rows={pageRows}
          getRowId={(r) => r.id}
          minWidth={1200}
          toolbar={
            <FilterBar
              searchPlaceholder="Search by overtime ID, name or share code"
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
          footer={<Pagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} noun="entries" onPageChange={setPage} />}
          emptyMessage="No overtime matches these filters."
        />
        <Card>
          <CardHeader title="Overtime rules" description="Overtime is calculated from attendance. Nobody types it in." />
          <ul className="flex list-disc flex-col gap-2 pl-5 text-[13px] text-ink-2">
            <li>Normal day: {formatDuration(ATTENDANCE_RULES.normalMinutesPerDay)} (after the break).</li>
            <li>Extra time under {ATTENDANCE_RULES.minimumOvertimeMinutes} minutes is not overtime.</li>
            <li>Overtime is rounded down to {ATTENDANCE_RULES.overtimeRoundingMinutes}-minute blocks.</li>
            <li>Overtime rate = hourly rate × {ATTENDANCE_RULES.overtimeRateMultiplier}.</li>
            <li>Only approved overtime goes into the wage report.</li>
          </ul>
        </Card>
      </div>
    </>
  );
}