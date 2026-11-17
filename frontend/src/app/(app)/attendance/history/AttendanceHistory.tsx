"use client";

import { useState } from "react";
import { Download, History } from "lucide-react";
import {
  Button,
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
import { formatCurrency } from "@/lib/utils";
import { downloadCsv } from "@/lib/csv";
import { formatDay, monthLabel } from "@/lib/dates";
import {
  formatDuration,
  inScope,
  overtimeMinutes,
  workedMinutes,
  type AttendanceRecord,
  type Employee,
} from "@/lib/attendance";
import { AuditHistoryModal } from "../AuditHistoryModal";

interface AttendanceHistoryProps {
  employees: Employee[];
  records: AttendanceRecord[];
}

export function AttendanceHistory({ employees, records }: AttendanceHistoryProps) {
  const { businessId, shopId, businesses, shops } = useApp();
  const team = employees.filter((e) => inScope(e, businessId, shopId));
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

  const columns: Column<AttendanceRecord>[] = [
    { key: "date", header: "Date", cell: (r) => <span className="whitespace-nowrap font-medium">{formatDay(r.date)}</span> },
    { key: "clockIn", header: "Clock-in", cell: (r) => r.clockIn ?? "—" },
    { key: "clockOut", header: "Clock-out", cell: (r) => r.clockOut ?? "—" },
    { key: "break", header: "Break", align: "right", cell: (r) => (r.clockIn ? `${r.breakMinutes} min` : "—") },
    { key: "worked", header: "Worked", align: "right", cell: (r) => (r.clockOut ? formatDuration(workedMinutes(r)) : "—") },
    {
      key: "overtime",
      header: "Overtime",
      align: "right",
      cell: (r) => {
        const ot = overtimeMinutes(workedMinutes(r));
        return ot ? <span className="font-semibold text-green-700">{formatDuration(ot)}</span> : "—";
      },
    },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "approval", header: "Approval", cell: (r) => <StatusBadge status={r.approval} /> },
    { key: "notes", header: "Notes", cell: (r) => <span className="text-xs text-muted">{r.notes ?? ""}</span> },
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
      <div className="grid gap-4 sm:grid-cols-[minmax(0,320px)_200px_auto] sm:items-end">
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
          <StatGrid>
            <StatCard label="Days worked" value={count("Present") + count("Late") + count("Half-day")} hint={`${count("Late")} late · ${count("Half-day")} half-day`} />
            <StatCard label="Absent" value={count("Absent")} tone={count("Absent") > 0 ? "danger" : "default"} hint={`${count("Holiday")} on holiday`} />
            <StatCard label="Total hours" value={formatDuration(worked)} hint="Rejected records not counted" />
            <StatCard label="Overtime" value={formatDuration(overtime)} tone="success" />
          </StatGrid>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
            <DataTable
              columns={columns}
              rows={rows}
              getRowId={(r) => r.id}
              minWidth={980}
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
                  value: `${businesses.find((b) => b.id === employee.businessId)?.name} · ${shops.find((s) => s.id === employee.shopId)?.name}`,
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