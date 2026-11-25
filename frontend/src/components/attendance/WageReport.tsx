"use client";

import { useState } from "react";
import { Check, Download, Info, Send, Undo2 } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  CellStack,
  DataTable,
  IconButton,
  SelectField,
  useApp,
  type Column,
  type Tone,
} from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { formatCurrency } from "@/lib/utils";
import { downloadCsv } from "@/lib/utils/csv";
import { monthLabel } from "@/lib/utils/dates";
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
  const canApprove = can("attendance.wages.approve");
  const periods = [...new Set(records.map((r) => r.date.slice(0, 7)))].sort().reverse();

  const [period, setPeriod] = useState(periods[0] ?? "");
  const [approvals, setApprovals] = useState(initialApprovals);
  const [flash, setFlash] = useState("");
  const [showRules, setShowRules] = useState(false);
  const [shopFilter, setShopFilter] = useState("all");

  const scopedTeam = employees.filter((e) => inScope(e, businessId, shopId));
  // Business / Shop filter: the table, totals, approvals and CSV follow it
  const team = scopedTeam.filter((e) => shopFilter === "all" || e.shopId === shopFilter);
  const rows = team.map((e) => buildWageRow(e, period, records, approvals, advances));

  // Group by branch (shop), in the same order as the shop list
  const branches = shops
    .map((s) => ({ shop: s, rows: rows.filter((r) => r.employee.shopId === s.id) }))
    .filter((b) => b.rows.length > 0);

  const sum = (list: WageRow[], key: "basicWage" | "overtimeAmount" | "deductions" | "totalPayable") =>
    list.reduce((s, r) => s + r[key], 0);
  const pendingRecords = rows.reduce((s, r) => s + r.pendingRecords, 0);

  function setStatus(list: WageRow[], status: WageApprovalStatus) {
    // TODO: POST /api/wages/{period}/status/ { employee_ids, status }
    setApprovals((prev) => ({
      ...prev,
      ...Object.fromEntries(list.map((r) => [`${r.employee.id}|${period}`, status])),
    }));
    const what = list.length === 1 ? `Wages for ${list[0].employee.name}` : `${list.length} wage records`;
    setFlash(`${what} ${status === "Pending" ? "sent for approval" : status === "Approved" ? "approved" : "sent back to draft"}.`);
  }

  function exportCsv() {
    downloadCsv(`wages-${period}.csv`, [
      [
        "Employee ID",
        "Employee name",
        "Business",
        "Shop",
        "Payment period",
        "Normal hours",
        "Overtime hours",
        "Basic wage",
        "Overtime amount",
        "EPF (8%)",
        "Advance",
        "Deductions",
        "Total payable",
        "Approval status",
      ],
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

  // Each branch has its own table, so shop and period aren't repeated on every row.
  // Related figures share one cell so the table fits the screen.
  const columns: Column<WageRow>[] = [
    {
      key: "name",
      header: "Employee",
      cell: (r) => (
        <CellStack
          primary={<span className="font-medium">{r.employee.name}</span>}
          secondary={
            <span className="whitespace-nowrap" title={`Hourly rate ${formatCurrency(r.employee.hourlyRate)}`}>
              {r.employee.id} · {r.daysWorked} days
            </span>
          }
        />
      ),
    },
    {
      key: "hours",
      header: "Hours",
      align: "right",
      cell: (r) => (
        <CellStack
          primary={<span className="whitespace-nowrap">{formatDuration(r.normalMinutes)}</span>}
          secondary={
            r.overtimeMinutes ? (
              <span className="whitespace-nowrap text-green-700">+{formatDuration(r.overtimeMinutes)} overtime</span>
            ) : (
              "no overtime"
            )
          }
        />
      ),
    },
    {
      key: "earnings",
      header: "Earnings",
      align: "right",
      cell: (r) => (
        <div
          title={`Basic ${formatCurrency(r.basicWage)} + overtime ${formatCurrency(r.overtimeAmount)}`}
          className="whitespace-nowrap"
        >
          <CellStack
            primary={formatCurrency(r.basicWage + r.overtimeAmount)}
            secondary={r.overtimeAmount ? `incl. OT ${formatCurrency(r.overtimeAmount)}` : "basic only"}
          />
        </div>
      ),
    },
    {
      key: "deductions",
      header: "Deductions",
      align: "right",
      cell: (r) => (
        <div
          title={`EPF ${formatCurrency(r.epf)} + advance ${formatCurrency(r.advance)}`}
          className="whitespace-nowrap"
        >
          <CellStack
            primary={<span className="text-red-700">− {formatCurrency(r.deductions)}</span>}
            secondary={r.advance ? `EPF + advance` : `EPF ${ATTENDANCE_RULES.epfEmployeeRate * 100}%`}
          />
        </div>
      ),
    },
    {
      key: "total",
      header: "Total payable",
      align: "right",
      cell: (r) => <span className="whitespace-nowrap text-[15px] font-bold">{formatCurrency(r.totalPayable)}</span>,
    },
    {
      key: "approval",
      header: "Status",
      cell: (r) => (
        <div className="flex flex-col items-start gap-0.5">
          <Badge tone={APPROVAL_TONE[r.approval]}>{r.approval}</Badge>
          {r.pendingRecords > 0 && (
            <span className="whitespace-nowrap text-xs text-amber-700">{r.pendingRecords} days pending</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      {/* Period, tools and the totals for everyone in the top-bar scope */}
      <div className="rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in">
        <div className="flex flex-wrap items-end gap-3 px-5 pb-4 pt-4">
          <div className="w-52">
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
          </div>
          <div className="w-52">
            <SelectField
              label="Payment period"
              name="period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              options={periods.map((p) => ({ value: p, label: monthLabel(p) }))}
            />
          </div>
          <Button
            variant="secondary"
            icon={<Info className="size-4" aria-hidden="true" />}
            onClick={() => setShowRules(true)}
          >
            How wages are calculated
          </Button>
          <Button variant="secondary" icon={<Download className="size-4" aria-hidden="true" />} onClick={exportCsv}>
            Download CSV
          </Button>
          <div className="ml-auto text-right">
            <p className="m-0 text-xs text-muted">Total payable · {monthLabel(period)}</p>
            <p className="m-0 text-2xl font-bold tabular-nums text-brand">
              {formatCurrency(sum(rows, "totalPayable"))}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-1 border-t border-line px-5 py-2.5 text-sm text-muted">
          <span>
            Employees <strong className="text-ink tabular-nums">{rows.length}</strong>
          </span>
          <span>
            Earnings{" "}
            <strong className="text-ink tabular-nums">
              {formatCurrency(sum(rows, "basicWage") + sum(rows, "overtimeAmount"))}
            </strong>
          </span>
          <span>
            Deductions{" "}
            <strong className="text-red-700 tabular-nums">− {formatCurrency(sum(rows, "deductions"))}</strong>
          </span>
        </div>
      </div>

      {flash && <Alert tone="success">{flash}</Alert>}
      {pendingRecords > 0 && (
        <Alert tone="warning">
          {pendingRecords} attendance records in {monthLabel(period)} are still waiting for approval and are{" "}
          <strong>not</strong> included. Approve them in Hours approval first.
        </Alert>
      )}

      {branches.map(({ shop, rows: branchRows }) => {
        const drafts = branchRows.filter((r) => r.approval === "Draft");
        const waiting = branchRows.filter((r) => r.approval === "Pending");
        return (
          <DataTable
            key={shop.id}
            columns={columns}
            rows={branchRows}
            getRowId={(r) => r.employee.id}
            minWidth={780}
            toolbar={
              // Branch name, its total and the approval buttons, at the top of the branch's table
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3">
                <div>
                  <h2 className="m-0 text-base font-semibold">{shop.name}</h2>
                  <p className="m-0 text-xs text-muted">
                    {branchRows.length} employee
                    {branchRows.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <span className="mr-2 text-sm text-muted">
                    Branch total{" "}
                    <strong className="text-base text-ink tabular-nums">
                      {formatCurrency(sum(branchRows, "totalPayable"))}
                    </strong>
                  </span>
                  {drafts.length > 0 && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Send className="size-4" aria-hidden="true" />}
                      onClick={() => setStatus(drafts, "Pending")}
                    >
                      Send {drafts.length} for approval
                    </Button>
                  )}
                  {waiting.length > 0 && canApprove && (
                    <Button
                      size="sm"
                      icon={<Check className="size-4" aria-hidden="true" />}
                      onClick={() => setStatus(waiting, "Approved")}
                    >
                      Approve {waiting.length}
                    </Button>
                  )}
                </div>
              </div>
            }
            // One employee at a time: Draft → send for approval → a manager approves
            actions={(r) => (
              <div className="inline-flex gap-1.5">
                {r.approval === "Draft" && (
                  <IconButton
                    label={`Send wages for ${r.employee.name} for approval`}
                    icon={<Send className="size-4" />}
                    onClick={() => setStatus([r], "Pending")}
                  />
                )}
                {r.approval === "Pending" && canApprove && (
                  <>
                    <IconButton
                      label={`Approve wages for ${r.employee.name}`}
                      icon={<Check className="size-4" />}
                      onClick={() => setStatus([r], "Approved")}
                    />
                    <IconButton
                      label={`Send wages for ${r.employee.name} back to draft`}
                      tone="danger"
                      icon={<Undo2 className="size-4" />}
                      onClick={() => setStatus([r], "Draft")}
                    />
                  </>
                )}
                {r.approval === "Pending" && !canApprove && (
                  <span className="whitespace-nowrap text-xs text-muted">Waiting for a manager</span>
                )}
              </div>
            )}
          />
        );
      })}
      {branches.length === 0 && <Alert>No employees in the selected business or shop.</Alert>}

      <Drawer
        open={showRules}
        onClose={() => setShowRules(false)}
        title="How wages are calculated"
        description="Only approved hours are paid."
      >
        <ol className="m-0 flex list-none flex-col gap-3 p-0 text-sm text-ink-2">
          {[
            ["Basic wage", "Normal hours × the employee's hourly rate."],
            ["Overtime", `Overtime hours × hourly rate × ${ATTENDANCE_RULES.overtimeRateMultiplier}.`],
            [
              "Deductions",
              `EPF ${ATTENDANCE_RULES.epfEmployeeRate * 100}% of the basic wage, plus any salary advances.`,
            ],
            ["Total payable", "Basic wage + overtime − deductions."],
            [
              "Approval",
              "Send a branch's wages for approval, then a manager approves them. Unapproved days are left out.",
            ],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-3 rounded-lg border border-line bg-surface px-3.5 py-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                {i + 1}
              </span>
              <span>
                <strong className="text-ink">{title}:</strong> {text}
              </span>
            </li>
          ))}
        </ol>
      </Drawer>
    </>
  );
}