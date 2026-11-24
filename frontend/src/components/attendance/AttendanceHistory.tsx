"use client";

import { useState } from "react";
import { Download, History } from "lucide-react";
import {
  Button,
  CellStack,
  DataTable,
  IconButton,
  KeyValueList,
  SelectField,
  StatCard,
  StatGrid,
  StatusBadge,
  useApp,
  type Column,
} from "@/components";
import { cn, formatCurrency } from "@/lib/utils";
import { downloadCsv } from "@/lib/utils/csv";
import { formatDay, monthLabel } from "@/lib/utils/dates";
import {
  formatDuration,
  inScope,
  overtimeMinutes,
  workedMinutes,
  type AttendanceRecord,
  type Employee,
} from "@/lib/attendance";
import { AuditHistoryModal } from "./AuditHistoryModal";

interface AttendanceHistoryProps {
  employees: Employee[];
  records: AttendanceRecord[];
}

export function AttendanceHistory({ employees, records }: AttendanceHistoryProps) {
  const { businessId, shopId, shops } = useApp();
  const [shopFilter, setShopFilter] = useState("all");
  const scopedTeam = employees.filter((e) => inScope(e, businessId, shopId));
  // The Business / Shop filter narrows the Employee list
  const team = scopedTeam.filter((e) => shopFilter === "all" || e.shopId === shopFilter);
  const months = [...new Set(records.map((r) => r.date.slice(0, 7)))].sort().reverse();

  const [pickedEmployee, setPickedEmployee] = useState("");
  const [month, setMonth] = useState(months[0] ?? "");
  const [historyFor, setHistoryFor] = useState<AttendanceRecord | null>(null);

  // If the top bar changes and the picked employee is no longer in scope, fall back to the first one
  const employee = team.find((e) => e.id === pickedEmployee) ?? team[0];
  const rows = employee
    ? records.filter((r) => r.employeeId === employee.id && r.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const counted = rows.filter((r) => r.approval !== "Rejected");
  const worked = counted.reduce((s, r) => s + workedMinutes(r), 0);
  const overtime = counted.reduce((s, r) => s + overtimeMinutes(workedMinutes(r)), 0);
  const count = (status: string) => rows.filter((r) => r.status === status).length;

    // Related details share one cell (clock-in + out + break, worked + overtime, status + approval) so the table fits the screen.
  const columns: Column<AttendanceRecord>[] = [
    { key: "date", header: "Date", cell: (r) => <span className="whitespace-nowrap font-medium">{formatDay(r.date)}</span> },
    {
      key: "clock",
      header: "Clock-in / out",
      cell: (r) =>
        r.clockIn ? (
          <CellStack
            primary={<span className="whitespace-nowrap">{`${r.clockIn} → ${r.clockOut ?? "—"}`}</span>}
            secondary={`Break ${r.breakMinutes} min`}
          />
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: "worked",
      header: "Worked",
      align: "right",
      cell: (r) => {
        if (!r.clockOut) return "—";
        const ot = overtimeMinutes(workedMinutes(r));
        return (
          <CellStack
            primary={<span className="whitespace-nowrap font-semibold">{formatDuration(workedMinutes(r))}</span>}
            secondary={
              ot ? <span className="whitespace-nowrap font-medium text-green-700">+{formatDuration(ot)} overtime</span> : undefined
            }
          />
        );
      },
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <div className="flex flex-col items-start gap-0.5">
          <StatusBadge status={r.status} />
          {/* Approval as a small line under the status, so the two aren't confused */}
          <span
            className={cn(
              "whitespace-nowrap text-xs",
              r.approval === "Approved" && "text-green-700",
              r.approval === "Pending" && "text-amber-700",
              r.approval === "Rejected" && "font-medium text-red-700",
            )}
          >
            {r.approval === "Pending" ? "Awaiting approval" : `Hours ${r.approval.toLowerCase()}`}
          </span>
        </div>
      ),
    },
    {
      key: "notes",
      header: "Notes",
      cell: (r) =>
        r.notes ? (
          <span className="line-clamp-2 max-w-56 text-xs text-muted" title={r.notes}>
            {r.notes}
          </span>
        ) : null,
    },
  ];
  function exportCsv() {
    if (!employee) return;
    downloadCsv(`attendance-${employee.shareCode}-${month}.csv`, [
      ["Date", "Clock-in", "Clock-out", "Break (min)", "Worked (h)", "Overtime (h)", "Status", "Approval", "Notes"],
      ...rows.map((r) => [
        r.date,
        r.clockIn ?? "",
        r.clockOut ?? "",
        r.breakMinutes,
        (workedMinutes(r) / 60).toFixed(2),
        (overtimeMinutes(workedMinutes(r)) / 60).toFixed(2),
        r.status,
        r.approval,
        r.notes ?? "",
      ]),
    ]);
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 sm:items-end lg:grid-cols-[200px_minmax(0,320px)_200px_auto]">
        <SelectField
          label="Business / Shop"
          name="shop"
          value={shopFilter}
          onChange={(e) => setShopFilter(e.target.value)}
          options={[
            { value: "all", label: "All shops" },
            ...shops.filter((s) => scopedTeam.some((e) => e.shopId === s.id)).map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
        <SelectField
          label="Employee"
          name="employee"
          value={employee?.id ?? ""}
          onChange={(e) => setPickedEmployee(e.target.value)}
          options={team.map((e) => ({ value: e.id, label: `${e.name} · ${e.shareCode}` }))}
        />
        <SelectField label="Month" name="month" value={month} onChange={(e) => setMonth(e.target.value)} options={months.map((m) => ({ value: m, label: monthLabel(m) }))} />
        <Button variant="secondary" icon={<Download className="size-4" aria-hidden="true" />} onClick={exportCsv} disabled={rows.length === 0} className="justify-self-start">
          Download CSV
        </Button>
      </div>

      {employee && (
        <>
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_260px]">
            <DataTable
              columns={columns}
              rows={rows}
              getRowId={(r) => r.id}
              minWidth={620}
              actions={(r) => (
                <IconButton
                  label={`Change history for ${formatDay(r.date)} (${r.history.length})`}
                  icon={<History className="size-4" />}
                  onClick={() => setHistoryFor(r)}
                />
              )}
              emptyMessage={`No attendance for ${employee.name} in ${monthLabel(month)}.`}
            />
            <KeyValueList
              title="Employee"
              items={[
                { label: "Employee", value: employee.name },
                { label: "Share code", value: employee.shareCode },
                { label: "Role", value: employee.role },
                {
                  label: "Business / Shop",
                  value: shops.find((s) => s.id === employee.shopId)?.name ?? "",
                },
                { label: "Usual shift", value: `${employee.shiftStart}–${employee.shiftEnd}` },
                { label: "Hourly rate", value: formatCurrency(employee.hourlyRate) },
              ]}
            />
          </div>
        </>
      )}

      {historyFor && employee && <AuditHistoryModal record={historyFor} employeeName={employee.name} onClose={() => setHistoryFor(null)} />}
    </>
  );
}