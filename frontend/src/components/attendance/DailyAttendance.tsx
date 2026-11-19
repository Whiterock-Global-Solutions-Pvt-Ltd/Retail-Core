"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, History, Pencil, Plus } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CellStack,
  DataTable,
  FilterBar,
  IconButton,
  StatCard,
  StatGrid,
  StatusBadge,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { addDays, dayOfWeek, formatDay } from "@/lib/dates";
import { useToday } from "@/lib/use-today";
import {
  ATTENDANCE_STATUSES,
  formatDuration,
  inScope,
  overtimeMinutes,
  workedMinutes,
  type AttendanceRecord,
  type Employee,
  type RotaShift,
} from "@/lib/attendance";
import { AttendanceFormModal } from "../attendance/AttendanceFormModal";
import { AuditHistoryModal } from "../attendance/AuditHistoryModal";
import { cn } from "@/lib/utils";

interface Row {
  employee: Employee;
  record?: AttendanceRecord;
  shift?: { start: string; end: string };
}

interface DailyAttendanceProps {
  employees: Employee[];
  initialRecords: AttendanceRecord[];
  rota: RotaShift[];
}

export function DailyAttendance({ employees, initialRecords, rota }: DailyAttendanceProps) {
  const today = useToday();
  const { businessId, shopId, businesses, shops } = useApp();

  const [picked, setPicked] = useState("");
  const date = picked || today;
  const [records, setRecords] = useState(initialRecords);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({ status: "all" });
  const [editing, setEditing] = useState<{ record?: AttendanceRecord; employeeId?: string } | null>(null);
  const [historyFor, setHistoryFor] = useState<AttendanceRecord | null>(null);
  const [flash, setFlash] = useState("");

  const team = useMemo(
    () => employees.filter((e) => e.status === "Active" && inScope(e, businessId, shopId)),
    [employees, businessId, shopId],
  );

  /** Planned shift: from the rota if there is one, otherwise the employee's usual shift on working days. */
  function shiftFor(employeeId: string, day: string) {
    const fromRota = rota.find((s) => s.employeeId === employeeId && s.date === day);
    if (fromRota) return { start: fromRota.start, end: fromRota.end };
    const e = employees.find((x) => x.id === employeeId);
    return e && e.workDays.includes(dayOfWeek(day)) ? { start: e.shiftStart, end: e.shiftEnd } : undefined;
  }

  const rows: Row[] = team.map((e) => ({
    employee: e,
    record: records.find((r) => r.employeeId === e.id && r.date === date),
    shift: date ? shiftFor(e.id, date) : undefined,
  }));

  const q = search.trim().toLowerCase();
  const visible = rows.filter((r) => {
    const status = r.record?.status ?? (r.shift ? "Not recorded" : "Day off");
    return (
      (filters.status === "all" || status === filters.status) &&
      (!q || r.employee.name.toLowerCase().includes(q) || r.employee.shareCode.toLowerCase().includes(q))
    );
  });

  const count = (fn: (r: Row) => boolean) => rows.filter(fn).length;
  const working = count((r) => ["Present", "Late", "Half-day"].includes(r.record?.status ?? ""));
  const late = count((r) => r.record?.status === "Late");
  const absent = count((r) => r.record?.status === "Absent");
  const holiday = count((r) => r.record?.status === "Holiday");
  const notRecorded = count((r) => !r.record && !!r.shift);

  const isFuture = !!today && date > today;
  
  const filterDefs: FilterDef[] = [
    {
      name: "status",
      label: "Status",
      options: [
        { value: "all", label: "All" },
        { value: "Not recorded", label: "Not recorded" },
        ...ATTENDANCE_STATUSES.map((s) => ({ value: s, label: s })),
        { value: "Day off", label: "Day off" },
      ],
    },
  ];

    // Related details share one cell (shop + business, clock-in + out + break, worked + overtime, status + approval) so the table fits the screen.
    // Related details share one cell (shop + business, clock-in + out + break, worked + overtime, status + approval) so the table fits the screen.
  const columns: Column<Row>[] = [
    {
      key: "employee",
      header: "Employee",
      cell: (r) => <CellStack primary={r.employee.name} secondary={`${r.employee.shareCode} · ${r.employee.role}`} />,
    },
    {
      key: "shop",
      header: "Business / Shop",
      cell: (r) => (
        <CellStack
          primary={shops.find((s) => s.id === r.employee.shopId)?.name ?? ""}
          secondary={businesses.find((b) => b.id === r.employee.businessId)?.name}
        />
      ),
    },
    {
      key: "shift",
      header: "Shift",
      cell: (r) =>
        r.shift ? (
          <span className="whitespace-nowrap">{`${r.shift.start}–${r.shift.end}`}</span>
        ) : (
          <span className="text-muted">Day off</span>
        ),
    },
    {
      key: "clock",
      header: "Clock-in / out",
      cell: (r) =>
        r.record?.clockIn ? (
          <CellStack
            primary={
              <span className="whitespace-nowrap">
                {r.record.clockIn} →{" "}
                {r.record.clockOut ?? <span className="text-xs font-medium text-green-700">● Still working</span>}
              </span>
            }
            secondary={`Break ${r.record.breakMinutes} min`}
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
        if (!r.record?.clockOut) return "—";
        const worked = workedMinutes(r.record);
        const ot = overtimeMinutes(worked);
        return (
          <CellStack
            primary={<span className="whitespace-nowrap font-semibold">{formatDuration(worked)}</span>}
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
      cell: (r) =>
        r.record ? (
          <div className="flex flex-col items-start gap-0.5">
            <StatusBadge status={r.record.status} />
            {/* Approval as a small line under the status, so the two aren't confused */}
            <span
              className={cn(
                "whitespace-nowrap text-xs",
                r.record.approval === "Approved" && "text-green-700",
                r.record.approval === "Pending" && "text-amber-700",
                r.record.approval === "Rejected" && "font-medium text-red-700",
              )}
            >
              {r.record.approval === "Pending" ? "Awaiting approval" : `Hours ${r.record.approval.toLowerCase()}`}
            </span>
          </div>
        ) : r.shift ? (
          <span className="whitespace-nowrap text-xs font-medium text-amber-700">Not recorded</span>
        ) : (
          <span className="text-xs text-muted">Day off</span>
        ),
    },
  ];

  function save(record: AttendanceRecord, isNew: boolean) {
    setRecords((prev) => (isNew ? [...prev, record] : prev.map((r) => (r.id === record.id ? record : r))));
    setEditing(null);
    const name = employees.find((e) => e.id === record.employeeId)?.name;
    setFlash(isNew ? `Attendance saved for ${name}. It now waits for manager approval.` : `${record.id} updated. The change is in its history.`);
  }

  if (!date) {
    return <Card><p className="text-sm text-muted">Loading today&apos;s attendance…</p></Card>;
  }

  return (
    <>
      {/* Date picker */}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" icon={<ChevronLeft className="size-4" aria-hidden="true" />} onClick={() => setPicked(addDays(date, -1))}>
          Previous day
        </Button>
        <input
          type="date"
          aria-label="Attendance date"
          value={date}
          onChange={(e) => e.target.value && setPicked(e.target.value)}
          className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-sm"
        />
        <Button variant="secondary" size="sm" onClick={() => setPicked(addDays(date, 1))}>
          Next day <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
        {date !== today && (
          <Button variant="ghost" size="sm" onClick={() => setPicked("")}>
            Back to today
          </Button>
        )}
        <span className="ml-auto text-sm font-semibold text-ink">
          {formatDay(date)}
          {date === today && <span className="ml-2 font-normal text-muted">(today)</span>}
        </span>
      </div>

      {flash && <Alert tone="success">{flash}</Alert>}
      {isFuture && <Alert>This date is in the future. You can see who is scheduled, but attendance can only be recorded on the day.</Alert>}

      <DataTable
        columns={columns}
        rows={visible}
        getRowId={(r) => r.employee.id}
        minWidth={860}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by name or share code"
            search={search}
            onSearchChange={setSearch}
            filters={filterDefs}
            values={filters}
            onChange={(name, value) => setFilters((f) => ({ ...f, [name]: value }))}
            onClear={() => {
              setFilters({ status: "all" });
              setSearch("");
            }}
          />
        }
        actions={(r) =>
          r.record ? (
            <div className="inline-flex gap-1.5">
              <IconButton label={`Edit attendance for ${r.employee.name}`} icon={<Pencil className="size-4" />} onClick={() => setEditing({ record: r.record })} />
              <IconButton label={`Change history for ${r.employee.name}`} icon={<History className="size-4" />} onClick={() => setHistoryFor(r.record!)} />
            </div>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              icon={<Plus className="size-4" aria-hidden="true" />}
              disabled={isFuture}
              onClick={() => {
                setFlash("");
                setEditing({ employeeId: r.employee.id });
              }}
            >
              Record
            </Button>
          )
        }
        emptyMessage={team.length === 0 ? "No employees in the selected business or shop." : "No employees match these filters."}
      />

      {editing && (
        <AttendanceFormModal
          employees={team}
          records={records}
          record={editing.record}
          employeeId={editing.employeeId}
          date={date}
          shiftStartFor={(id, day) => shiftFor(id, day)?.start}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
      {historyFor && (
        <AuditHistoryModal
          record={historyFor}
          employeeName={employees.find((e) => e.id === historyFor.employeeId)?.name ?? ""}
          onClose={() => setHistoryFor(null)}
        />
      )}
    </>
  );
}