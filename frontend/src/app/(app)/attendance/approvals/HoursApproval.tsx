"use client";

import { useState } from "react";
import { Check, History, X } from "lucide-react";
import {
  Alert,
  Button,
  CellStack,
  DataTable,
  FilterBar,
  IconButton,
  Modal,
  StatCard,
  StatGrid,
  StatusBadge,
  TextAreaField,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { formatCurrency } from "@/lib/utils";
import { formatDay, nowLocal } from "@/lib/dates";
import {
  formatDuration,
  inScope,
  overtimeMinutes,
  overtimeRate,
  workedMinutes,
  type ApprovalStatus,
  type AttendanceRecord,
  type Employee,
} from "@/lib/attendance";
import { AuditHistoryModal } from "../AuditHistoryModal";

export function HoursApproval({ employees, initialRecords }: { employees: Employee[]; initialRecords: AttendanceRecord[] }) {
  const { businessId, shopId, shops, user, can } = useApp();
  const canApprove = can("approve_attendance");

  const [records, setRecords] = useState(initialRecords);
  const [filters, setFilters] = useState<Record<string, string>>({ approval: "Pending" });
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejecting, setRejecting] = useState<AttendanceRecord[] | null>(null);
  const [historyFor, setHistoryFor] = useState<AttendanceRecord | null>(null);
  const [flash, setFlash] = useState("");

  const byId = new Map(employees.map((e) => [e.id, e]));
  const scoped = records.filter((r) => inScope(r, businessId, shopId));
  const q = search.trim().toLowerCase();
  const rows = scoped
    .filter(
      (r) =>
        r.approval === filters.approval &&
        (!q || `${r.id} ${byId.get(r.employeeId)?.name} ${byId.get(r.employeeId)?.shareCode}`.toLowerCase().includes(q)),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 100);

  const pending = scoped.filter((r) => r.approval === "Pending");
  const pendingMinutes = pending.reduce((s, r) => s + workedMinutes(r), 0);
  const pendingOtPay = pending.reduce((s, r) => {
    const e = byId.get(r.employeeId);
    return s + (e ? (overtimeMinutes(workedMinutes(r)) / 60) * overtimeRate(e) : 0);
  }, 0);
  const editedAfterApproval = pending.filter((r) => r.history.some((h) => h.change.includes("sent for approval again"))).length;

  const selectedRows = rows.filter((r) => selected.has(r.id));
  const allOnPageSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  function decide(list: AttendanceRecord[], approval: ApprovalStatus, comment?: string) {
    const ids = new Set(list.map((r) => r.id));
    // TODO: POST /api/attendance/approve/ { ids, approval, comment }
    setRecords((prev) =>
      prev.map((r) =>
        ids.has(r.id)
          ? {
              ...r,
              approval,
              history: [...r.history, { at: nowLocal(), by: user.fullName, change: approval === "Approved" ? "Hours approved" : `Hours rejected: ${comment}` }],
            }
          : r,
      ),
    );
    setSelected(new Set());
    setFlash(`${list.length} record${list.length > 1 ? "s" : ""} ${approval.toLowerCase()}.`);
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const filterDefs: FilterDef[] = [
    { name: "approval", label: "Show", options: ["Pending", "Approved", "Rejected"].map((v) => ({ value: v, label: v })) },
  ];

  const columns: Column<AttendanceRecord>[] = [
    ...(filters.approval === "Pending" && canApprove
      ? [
          {
            key: "select",
            header: "Select",
            cell: (r: AttendanceRecord) => (
              <input
                type="checkbox"
                className="size-4 accent-brand"
                checked={selected.has(r.id)}
                onChange={() => toggle(r.id)}
                aria-label={`Select ${r.id}`}
              />
            ),
          },
        ]
      : []),
    {
      key: "employee",
      header: "Employee",
      cell: (r) => <CellStack primary={byId.get(r.employeeId)?.name ?? r.employeeId} secondary={`${byId.get(r.employeeId)?.shareCode} · ${shops.find((s) => s.id === r.shopId)?.name}`} />,
    },
    { key: "date", header: "Date", cell: (r) => <span className="whitespace-nowrap">{formatDay(r.date)}</span> },
    { key: "times", header: "Clock-in / out", cell: (r) => (r.clockIn ? `${r.clockIn} – ${r.clockOut ?? "…"}` : "—") },
    { key: "break", header: "Break", align: "right", cell: (r) => (r.clockIn ? `${r.breakMinutes} min` : "—") },
    { key: "worked", header: "Worked", align: "right", cell: (r) => <span className="font-semibold">{formatDuration(workedMinutes(r))}</span> },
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
    { key: "submittedBy", header: "Submitted by", cell: (r) => <CellStack primary={r.submittedBy} secondary={r.notes} /> },
    {
      key: "changes",
      header: "Changes",
      cell: (r) =>
        r.history.length > 1 ? (
          <span className="whitespace-nowrap text-xs font-medium text-amber-700">Edited {r.history.length - 1}×</span>
        ) : (
          <span className="text-xs text-muted">None</span>
        ),
    },
  ];

  return (
    <>
      <StatGrid>
        <StatCard label="Waiting for approval" value={pending.length} tone={pending.length ? "warning" : "default"} />
        <StatCard label="Hours waiting" value={formatDuration(pendingMinutes)} />
        <StatCard label="Overtime pay waiting" value={formatCurrency(pendingOtPay)} />
        <StatCard label="Edited after approval" value={editedAfterApproval} tone={editedAfterApproval ? "warning" : "default"} hint="Check these carefully" />
      </StatGrid>

      {flash && <Alert tone="success">{flash}</Alert>}
      {!canApprove && <Alert tone="warning">You can see submitted hours, but only managers with attendance approval rights can approve them.</Alert>}

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        minWidth={1250}
        toolbar={
          <>
            <FilterBar
              searchPlaceholder="Search by record ID, name or share code"
              search={search}
              onSearchChange={setSearch}
              filters={filterDefs}
              values={filters}
              onChange={(name, value) => {
                setFilters((f) => ({ ...f, [name]: value }));
                setSelected(new Set());
              }}
              onClear={() => {
                setFilters({ approval: "Pending" });
                setSearch("");
              }}
            />
            {filters.approval === "Pending" && canApprove && rows.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-b border-line bg-gray-50 px-4 py-3">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSelected(allOnPageSelected ? new Set() : new Set(rows.map((r) => r.id)))}
                >
                  {allOnPageSelected ? "Clear selection" : `Select all (${rows.length})`}
                </Button>
                <span className="text-[13px] text-muted">{selectedRows.length} selected</span>
                <Button
                  size="sm"
                  className="ml-auto"
                  icon={<Check className="size-4" aria-hidden="true" />}
                  disabled={selectedRows.length === 0}
                  onClick={() => decide(selectedRows, "Approved")}
                >
                  Approve selected
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  icon={<X className="size-4" aria-hidden="true" />}
                  disabled={selectedRows.length === 0}
                  onClick={() => setRejecting(selectedRows)}
                >
                  Reject selected
                </Button>
              </div>
            )}
          </>
        }
        actions={(r) => (
          <div className="inline-flex gap-1.5">
            {r.approval === "Pending" && canApprove && (
              <>
                <IconButton label={`Approve ${r.id}`} icon={<Check className="size-4" />} onClick={() => decide([r], "Approved")} />
                <IconButton label={`Reject ${r.id}`} tone="danger" icon={<X className="size-4" />} onClick={() => setRejecting([r])} />
              </>
            )}
            <IconButton label={`Change history for ${r.id}`} icon={<History className="size-4" />} onClick={() => setHistoryFor(r)} />
          </div>
        )}
        emptyMessage={filters.approval === "Pending" ? "Nothing waiting for approval. 🎉" : "No records found."}
      />

      {rejecting && <RejectModal count={rejecting.length} onClose={() => setRejecting(null)} onReject={(c) => {
        decide(rejecting, "Rejected", c);
        setRejecting(null);
      }} />}
      {historyFor && (
        <AuditHistoryModal record={historyFor} employeeName={byId.get(historyFor.employeeId)?.name ?? ""} onClose={() => setHistoryFor(null)} />
      )}
    </>
  );
}

function RejectModal({ count, onClose, onReject }: { count: number; onClose: () => void; onReject: (comment: string) => void }) {
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  return (
    <Modal
      open
      onClose={onClose}
      title={`Reject ${count} record${count > 1 ? "s" : ""}?`}
      description="The reason is saved in each record's history so the branch can fix it."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => (comment.trim() ? onReject(comment.trim()) : setError("Enter a reason for rejecting."))}
          >
            Reject
          </Button>
        </>
      }
    >
      <TextAreaField
        label="Reason"
        name="reason"
        required
        value={comment}
        onChange={(e) => {
          setComment(e.target.value);
          setError("");
        }}
        placeholder="e.g. Clock-out time doesn't match the CCTV"
        error={error}
      />
    </Modal>
  );
}