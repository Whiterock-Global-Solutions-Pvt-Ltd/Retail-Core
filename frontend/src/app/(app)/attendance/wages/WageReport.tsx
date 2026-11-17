"use client";

import { useState } from "react";
import { Check, Download, Send } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  CellStack,
  DataTable,
  IconButton,
  SelectField,
  StatCard,
  StatGrid,
  useApp,
  type Column,
  type Tone,
} from "@/components";
import { formatCurrency } from "@/lib/utils";
import { downloadCsv } from "@/lib/csv";
import { monthLabel } from "@/lib/dates";
import {
  ATTENDANCE_RULES,
  buildWageRow,
  formatDuration,
  inScope,
  type AttendanceRecord,
  type Employee,
  type SalaryAdvance,
  type WageApprovalStatus,
  type WageRow,
} from "@/lib/attendance";

const APPROVAL_TONE: Record<WageApprovalStatus, Tone> = { Draft: "neutral", Pending: "warning", Approved: "success" };

interface WageReportProps {
  employees: Employee[];
  records: AttendanceRecord[];
  initialApprovals: Record<string, WageApprovalStatus>;
  advances: SalaryAdvance[];
}

export function WageReport({ employees, records, initialApprovals, advances }: WageReportProps) {
  const { businessId, shopId, businesses, shops, can } = useApp();
  const canApprove = can("approve_attendance");
  const periods = [...new Set(records.map((r) => r.date.slice(0, 7)))].sort().reverse();

  const [period, setPeriod] = useState(periods[0] ?? "");
  const [approvals, setApprovals] = useState(initialApprovals);
  const [flash, setFlash] = useState("");

  const team = employees.filter((e) => inScope(e, businessId, shopId));
  const rows = team.map((e) => buildWageRow(e, period, records, approvals, advances));

  // Group by branch (shop), in the same order as the shop list
  const branches = shops
    .map((s) => ({ shop: s, rows: rows.filter((r) => r.employee.shopId === s.id) }))
    .filter((b) => b.rows.length > 0);

  const sum = (list: WageRow[], key: "basicWage" | "overtimeAmount" | "deductions" | "totalPayable") => list.reduce((s, r) => s + r[key], 0);
  const pendingRecords = rows.reduce((s, r) => s + r.pendingRecords, 0);

  function setStatus(list: WageRow[], status: WageApprovalStatus) {
    // TODO: POST /api/wages/{period}/status/ { employee_ids, status }
    setApprovals((prev) => ({ ...prev, ...Object.fromEntries(list.map((r) => [`${r.employee.id}|${period}`, status])) }));
    setFlash(`${list.length} wage record${list.length > 1 ? "s" : ""} ${status === "Pending" ? "sent for approval" : "approved"}.`);
  }

  function exportCsv() {
    downloadCsv(`wages-${period}.csv`, [
      ["Employee ID", "Employee name", "Business", "Shop", "Payment period", "Normal hours", "Overtime hours", "Basic wage", "Overtime amount", "EPF (8%)", "Advance", "Deductions", "Total payable", "Approval status"],
      ...rows.map((r) => [
        r.employee.id,
        r.employee.name,
        businesses.find((b) => b.id === r.employee.businessId)?.name ?? "",
        shops.find((s) => s.id === r.employee.shopId)?.name ?? "",
        monthLabel(period),
        (r.normalMinutes / 60).toFixed(2),
        (r.overtimeMinutes / 60).toFixed(2),
        r.basicWage.toFixed(2),
        r.overtimeAmount.toFixed(2),
        r.epf.toFixed(2),
        r.advance.toFixed(2),
        r.deductions.toFixed(2),
        r.totalPayable.toFixed(2),
        r.approval,
      ]),
    ]);
  }

  const columns: Column<WageRow>[] = [
    { key: "id", header: "Employee ID", cell: (r) => <span className="whitespace-nowrap font-semibold">{r.employee.id}</span> },
    { key: "name", header: "Employee name", cell: (r) => <CellStack primary={r.employee.name} secondary={`${r.daysWorked} days · ${formatCurrency(r.employee.hourlyRate)}/h`} /> },
    {
      key: "shop",
      header: "Business / Shop",
      cell: (r) => <CellStack primary={shops.find((s) => s.id === r.employee.shopId)?.name ?? ""} secondary={businesses.find((b) => b.id === r.employee.businessId)?.name} />,
    },
    { key: "period", header: "Payment period", cell: () => <span className="whitespace-nowrap">{monthLabel(period)}</span> },
    { key: "normal", header: "Normal hours", align: "right", cell: (r) => formatDuration(r.normalMinutes) },
    { key: "ot", header: "Overtime hours", align: "right", cell: (r) => formatDuration(r.overtimeMinutes) },
    { key: "basic", header: "Basic wage", align: "right", cell: (r) => <span className="whitespace-nowrap">{formatCurrency(r.basicWage)}</span> },
    { key: "otAmount", header: "Overtime amount", align: "right", cell: (r) => <span className="whitespace-nowrap">{formatCurrency(r.overtimeAmount)}</span> },
    {
      key: "deductions",
      header: "Deductions",
      align: "right",
      cell: (r) => (
        <div className="whitespace-nowrap" title={`EPF ${formatCurrency(r.epf)} + advance ${formatCurrency(r.advance)}`}>
          <CellStack primary={formatCurrency(r.deductions)} secondary={r.advance ? `incl. advance ${formatCurrency(r.advance)}` : "EPF 8%"} />
        </div>
      ),
    },
    { key: "total", header: "Total payable", align: "right", cell: (r) => <span className="whitespace-nowrap font-bold">{formatCurrency(r.totalPayable)}</span> },
    {
      key: "approval",
      header: "Approval status",
      cell: (r) => (
        <div className="flex flex-col items-start gap-1">
          <Badge tone={APPROVAL_TONE[r.approval]}>{r.approval}</Badge>
          {r.pendingRecords > 0 && <span className="whitespace-nowrap text-xs text-amber-700">{r.pendingRecords} days not approved</span>}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-52">
          <SelectField label="Payment period" name="period" value={period} onChange={(e) => setPeriod(e.target.value)} options={periods.map((p) => ({ value: p, label: monthLabel(p) }))} />
        </div>
        <Button variant="secondary" icon={<Download className="size-4" aria-hidden="true" />} onClick={exportCsv}>
          Download CSV
        </Button>
      </div>

      <StatGrid>
        <StatCard label="Total payable" value={formatCurrency(sum(rows, "totalPayable"))} hint={`${rows.length} employees · ${monthLabel(period)}`} />
        <StatCard label="Basic wages" value={formatCurrency(sum(rows, "basicWage"))} />
        <StatCard label="Overtime pay" value={formatCurrency(sum(rows, "overtimeAmount"))} tone="success" />
        <StatCard label="Deductions" value={formatCurrency(sum(rows, "deductions"))} hint="EPF + salary advances" />
      </StatGrid>

      {flash && <Alert tone="success">{flash}</Alert>}
      {pendingRecords > 0 && (
        <Alert tone="warning">
          {pendingRecords} attendance records in {monthLabel(period)} are still waiting for approval and are <strong>not</strong> included.
          Approve them in Hours approval first.
        </Alert>
      )}
      <p className="-mb-2 text-[13px] text-muted">
        Basic wage = normal hours × hourly rate. Overtime = overtime hours × hourly rate × {ATTENDANCE_RULES.overtimeRateMultiplier}. Deductions = EPF{" "}
        {ATTENDANCE_RULES.epfEmployeeRate * 100}% of basic wage + salary advances. Only approved hours are paid.
      </p>

      {branches.map(({ shop, rows: branchRows }) => {
        const drafts = branchRows.filter((r) => r.approval === "Draft");
        const waiting = branchRows.filter((r) => r.approval === "Pending");
        return (
          <section key={shop.id} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">
                {shop.name} <span className="font-normal text-muted">· {businesses.find((b) => b.id === shop.businessId)?.name}</span>
              </h2>
              <div className="ml-auto flex gap-2">
                {drafts.length > 0 && (
                  <Button size="sm" variant="secondary" icon={<Send className="size-4" aria-hidden="true" />} onClick={() => setStatus(drafts, "Pending")}>
                    Send {drafts.length} for approval
                  </Button>
                )}
                {waiting.length > 0 && canApprove && (
                  <Button size="sm" icon={<Check className="size-4" aria-hidden="true" />} onClick={() => setStatus(waiting, "Approved")}>
                    Approve {waiting.length}
                  </Button>
                )}
              </div>
            </div>
            <DataTable
              columns={columns}
              rows={branchRows}
              getRowId={(r) => r.employee.id}
              minWidth={1300}
              actions={(r) =>
                r.approval === "Pending" && canApprove ? (
                  <IconButton label={`Approve wages for ${r.employee.name}`} icon={<Check className="size-4" />} onClick={() => setStatus([r], "Approved")} />
                ) : null
              }
              footer={
                <p className="flex flex-wrap justify-end gap-x-6 gap-y-1 border-t border-line px-4 py-3 text-[13px] text-muted">
                  <span>
                    Basic <strong className="text-ink">{formatCurrency(sum(branchRows, "basicWage"))}</strong>
                  </span>
                  <span>
                    Overtime <strong className="text-ink">{formatCurrency(sum(branchRows, "overtimeAmount"))}</strong>
                  </span>
                  <span>
                    Deductions <strong className="text-ink">{formatCurrency(sum(branchRows, "deductions"))}</strong>
                  </span>
                  <span>
                    Branch total <strong className="text-ink">{formatCurrency(sum(branchRows, "totalPayable"))}</strong>
                  </span>
                </p>
              }
            />
          </section>
        );
      })}
      {branches.length === 0 && <Alert>No employees in the selected business or shop.</Alert>}
    </>
  );
}