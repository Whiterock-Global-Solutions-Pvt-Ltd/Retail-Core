"use client";

import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import {
  Button,
  CellStack,
  DataTable,
  FilterBar,
  Pagination,
  StatusBadge,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { formatCurrency } from "@/lib/utils";
import { formatDay, monthLabel } from "@/lib/utils/dates";
import {
  ATTENDANCE_RULES,
  buildOvertime,
  formatDuration,
  inScope,
  type AttendanceRecord,
  type Employee,
  type OvertimeRow,
} from "@/lib/attendance";
import { AttendanceTabs } from "./AttendanceTabs";

const PAGE_SIZE = 15;
const EMPTY_FILTERS: Record<string, string> = { month: "all", shop: "all", employee: "all", approval: "all" };

export function OvertimeList({ employees, records }: { employees: Employee[]; records: AttendanceRecord[] }) {
  const { businessId, shopId, shops } = useApp();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [showRules, setShowRules] = useState(false);

  // Overtime is worked out from attendance, using the rules in lib/attendance.ts
  const all = useMemo(() => buildOvertime(records, employees), [records, employees]);
  const scoped = all.filter((r) => inScope(r, businessId, shopId));
  const months = [...new Set(all.map((r) => r.date.slice(0, 7)))].sort().reverse();

  const filtered = scoped.filter(
    (r) =>
      (filters.month === "all" || r.date.startsWith(filters.month)) &&
      (filters.shop === "all" || r.shopId === filters.shop) &&
      (filters.employee === "all" || r.employee.id === filters.employee) &&
      (filters.approval === "all" || r.approval === filters.approval) &&
      (!search.trim() ||
        `${r.id} ${r.employee.name} ${r.employee.shareCode}`.toLowerCase().includes(search.trim().toLowerCase())),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const filterDefs: FilterDef[] = [
    {
      name: "month",
      label: "Month",
      options: [{ value: "all", label: "All" }, ...months.map((m) => ({ value: m, label: monthLabel(m) }))],
    },
    {
      name: "shop",
      label: "Business / Shop",
      // Only shops that have overtime
      options: [
        { value: "all", label: "All shops" },
        ...shops.filter((s) => scoped.some((r) => r.shopId === s.id)).map((s) => ({ value: s.id, label: s.name })),
      ],
    },
    {
      name: "employee",
      label: "Employee",
      // Narrowed to the chosen shop
      options: [
        { value: "all", label: "All" },
        ...employees
          .filter((e) => inScope(e, businessId, shopId) && (filters.shop === "all" || e.shopId === filters.shop))
          .map((e) => ({ value: e.id, label: e.name })),
      ],
    },
    {
      name: "approval",
      label: "Approval",
      options: ["all", "Pending", "Approved", "Rejected"].map((v) => ({ value: v, label: v === "all" ? "All" : v })),
    },
  ];

  // Related details share one cell (ID + date, overtime + normal hours, amount + rate) so the table fits the screen.
  const columns: Column<OvertimeRow>[] = [
    {
      key: "id",
      header: "Overtime",
      cell: (r) => (
        <CellStack
          primary={<span className="whitespace-nowrap font-semibold">{r.id}</span>}
          secondary={<span className="whitespace-nowrap">{formatDay(r.date)}</span>}
        />
      ),
    },
    {
      key: "employee",
      header: "Employee",
      cell: (r) => <CellStack primary={r.employee.name} secondary={r.employee.shareCode} />,
    },
    {
      key: "shop",
      header: "Business / Shop",
      cell: (r) => (
        <CellStack
          primary={shops.find((s) => s.id === r.shopId)?.name ?? ""}
        />
      ),
    },
    {
      key: "overtime",
      header: "Overtime",
      align: "right",
      cell: (r) => (
        <CellStack
          primary={<span className="whitespace-nowrap font-semibold">{formatDuration(r.overtimeMinutes)}</span>}
          secondary={<span className="whitespace-nowrap">after {formatDuration(r.normalMinutes)} normal</span>}
        />
      ),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (r) => (
        <CellStack
          primary={<span className="whitespace-nowrap font-semibold">{formatCurrency(r.amount)}</span>}
          secondary={<span className="whitespace-nowrap">{formatCurrency(r.rate)}/h</span>}
        />
      ),
    },
    {
      key: "notes",
      header: "Notes",
      cell: (r) =>
        r.notes ? (
          <span className="line-clamp-2 max-w-48 text-xs text-muted" title={r.notes}>
            {r.notes}
          </span>
        ) : null,
    },
    { key: "approval", header: "Approval", cell: (r) => <StatusBadge status={r.approval} /> },
  ];

  return (
    <>
      {/* Tabs drawn here so "Overtime rules" can sit at the right end of the tab row */}
      <AttendanceTabs
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={<Info className="size-4" aria-hidden="true" />}
            onClick={() => setShowRules(true)}
          >
            Overtime rules
          </Button>
        }
      />
      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(r) => r.id}
        minWidth={820}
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
              setFilters((f) => {
                const next = { ...f, [name]: value };
                // A new shop clears an employee who works elsewhere
                if (name === "shop" && value !== "all" && employees.find((e) => e.id === f.employee)?.shopId !== value) next.employee = "all";
                return next;
              });
              setPage(1);
            }}
            onClear={() => {
              setFilters(EMPTY_FILTERS);
              setSearch("");
              setPage(1);
            }}
          />
        }
        footer={
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            total={filtered.length}
            noun="entries"
            onPageChange={setPage}
          />
        }
        emptyMessage="No overtime matches these filters."
      />

      <Drawer
        open={showRules}
        onClose={() => setShowRules(false)}
        title="Overtime rules"
        description="Overtime is calculated from attendance. Nobody types it in."
      >
        <ol className="m-0 flex list-none flex-col gap-3 p-0 text-sm text-ink-2">
          {[
            `A normal day is ${formatDuration(ATTENDANCE_RULES.normalMinutesPerDay)} of work, after the break.`,
            `Extra time under ${ATTENDANCE_RULES.minimumOvertimeMinutes} minutes is not counted as overtime.`,
            `Overtime is rounded down to ${ATTENDANCE_RULES.overtimeRoundingMinutes}-minute blocks.`,
            `Overtime rate = the employee's hourly rate × ${ATTENDANCE_RULES.overtimeRateMultiplier}.`,
            "Only approved overtime goes into the wage report.",
          ].map((rule, i) => (
            <li key={rule} className="flex gap-3 rounded-lg border border-line bg-surface px-3.5 py-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                {i + 1}
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>
      </Drawer>
    </>
  );
}