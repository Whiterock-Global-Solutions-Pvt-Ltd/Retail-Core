"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, History, Pencil, Plus, Upload, Users } from "lucide-react";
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
import { addDays, dayOfWeek, formatDay } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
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
import { AttendanceTabs } from "./AttendanceTabs";
import { BulkAttendanceDrawer } from "./BulkAttendanceDrawer";
import { ImportAttendanceDrawer } from "./ImportAttendanceDrawer";
import { downloadCsv } from "@/lib/utils/csv";
import { cn } from "@/lib/utils";

import { companyHolidaysOn, type CompanyHoliday } from "@/lib/attendance/company-holidays";
interface Row {
  employee: Employee;
  record?: AttendanceRecord;
  shift?: { start: string; end: string };
}

interface DailyAttendanceProps {
  employees: Employee[];
  initialRecords: AttendanceRecord[];
  rota: RotaShift[];
  /** Public holidays and shop closures */
  companyHolidays: CompanyHoliday[];
}

export function DailyAttendance({ employees, initialRecords, rota, companyHolidays }: DailyAttendanceProps) {
  const today = useToday();
  const { businessId, shopId, shops, access } = useApp();
  const allowed = access("attendance.daily");

  const [picked, setPicked] = useState("");
  const date = picked || today;
  const [records, setRecords] = useState(initialRecords);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({ shop: "all", status: "all" });
  const [editing, setEditing] = useState<{ record?: AttendanceRecord; employeeId?: string } | null>(null);
  const [historyFor, setHistoryFor] = useState<AttendanceRecord | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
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
      (filters.shop === "all" || r.employee.shopId === filters.shop) &&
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
      name: "shop",
      label: "Business / Shop",
      options: [{ value: "all", label: "All shops" }, ...shops.filter((s) => team.some((e) => e.shopId === s.id)).map((s) => ({ value: s.id, label: s.name }))],
    },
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

  // Related details share one cell (clock-in + out + break, worked + overtime, status + approval) so the table fits the screen.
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

  const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? "";
  // Employees with no attendance yet on this day: the ones bulk entry can record
  const unrecorded = rows.filter((r) => !r.record).map((r) => r.employee);

  function saveBulk(added: AttendanceRecord[], how = "saved") {
    setRecords((prev) => [...prev, ...added]);
    setBulkOpen(false);
    setImportOpen(false);
    const days = new Set(added.map((r) => r.date)).size;
    setFlash(
      `Attendance ${how} for ${added.length} ${added.length === 1 ? "record" : "records"}${days > 1 ? ` across ${days} days` : ""}. It now waits for manager approval.`,
    );
  }

  /** The rows on screen (current filters) for this day, as CSV. */
  function exportCsv() {
    downloadCsv(`attendance-${date}.csv`, [
      ["Date", "Employee", "Share code", "Position", "Shop", "Shift", "Clock-in", "Clock-out", "Break (min)", "Worked (h)", "Overtime (h)", "Status", "Approval", "Notes"],
      ...visible.map((r) => {
        const rec = r.record;
        const worked = rec?.clockOut ? workedMinutes(rec) : 0;
        return [
          date,
          r.employee.name,
          r.employee.shareCode,
          r.employee.role,
          shopName(r.employee.shopId),
          r.shift ? `${r.shift.start}-${r.shift.end}` : "Day off",
          rec?.clockIn ?? "",
          rec?.clockOut ?? "",
          rec ? rec.breakMinutes : "",
          rec?.clockOut ? (worked / 60).toFixed(2) : "",
          rec?.clockOut ? (overtimeMinutes(worked) / 60).toFixed(2) : "",
          rec?.status ?? (r.shift ? "Not recorded" : "Day off"),
          rec?.approval ?? "",
          rec?.notes ?? "",
        ];
      }),
    ]);
  }

  function save(record: AttendanceRecord, isNew: boolean) {
    setRecords((prev) => (isNew ? [...prev, record] : prev.map((r) => (r.id === record.id ? record : r))));
    setEditing(null);
    const name = employees.find((e) => e.id === record.employeeId)?.name;
    setFlash(isNew ? `Attendance saved for ${name}. It now waits for manager approval.` : `${record.id} updated. The change is in its history.`);
  }

  const tabs = <AttendanceTabs />;

  /** Import / Export / Bulk attendance, shown at the right of the date row. */
  const actionButtons = (
    <>
      {allowed.add && (
      <Button
        size="sm"
        variant="secondary"
        icon={<Upload className="size-4" aria-hidden="true" />}
        title="Add attendance from a CSV file (Excel)"
        onClick={() => {
          setFlash("");
          setImportOpen(true);
        }}
      >
        Import
      </Button>
      )}
      <Button
        size="sm"
        variant="secondary"
        icon={<Download className="size-4" aria-hidden="true" />}
        onClick={exportCsv}
        disabled={visible.length === 0}
        title="Download this day's attendance (with the current filters) as CSV"
      >
        Export
      </Button>
      {allowed.add && (
      <Button
        size="sm"
        icon={<Users className="size-4" aria-hidden="true" />}
        disabled={isFuture || unrecorded.length === 0}
        title={
          isFuture
            ? "Attendance can only be recorded on the day"
            : unrecorded.length === 0
              ? "Everyone already has attendance on this day"
              : "Record attendance for several employees at once"
        }
        onClick={() => {
          setFlash("");
          setBulkOpen(true);
        }}
      >
        Bulk attendance
      </Button>
      )}
    </>
  );

  if (!date) {
    return (
      <>
        {tabs}
        <Card><p className="text-sm text-muted">Loading today&apos;s attendance…</p></Card>
      </>
    );
  }

  // Public holidays / shop closures on this date for the shops in view
  const scopeShopIds = shops.filter((sh) => (shopId !== "all" ? sh.id === shopId : businessId === "all" || sh.businessId === businessId)).map((sh) => sh.id);
  const holidaysToday = companyHolidaysOn(companyHolidays, scopeShopIds, date);

  return (
    <>
      {tabs}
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
        <span className="px-1 text-sm font-semibold text-ink">
          {formatDay(date)}
          {date === today && <span className="ml-1.5 font-normal text-muted">(today)</span>}
        </span>
        {date !== today && (
          <Button variant="ghost" size="sm" onClick={() => setPicked("")}>
            Back to today
          </Button>
        )}
        <div className="flex flex-wrap gap-2 sm:ml-auto">{actionButtons}</div>
      </div>

      {flash && <Alert tone="success">{flash}</Alert>}
      {holidaysToday.length > 0 && (
        <Alert tone="info">
          {holidaysToday
            .map(
              (h) =>
                `${h.name}: ${h.kind.toLowerCase()} for ${h.allShops ? "all shops" : h.shopIds.map((id) => shops.find((s) => s.id === id)?.name ?? id).join(", ")}${h.paid ? " (paid)" : " (unpaid)"}`,
            )
            .join(" · ")}
          . Staff there aren&apos;t expected to work; record &quot;Holiday&quot; for anyone who doesn&apos;t.
        </Alert>
      )}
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
              setFilters({ shop: "all", status: "all" });
              setSearch("");
            }}
          />
        }
        actions={(r) =>
          r.record ? (
            <div className="inline-flex gap-1.5">
              {allowed.edit && (
                <IconButton label={`Edit attendance for ${r.employee.name}`} icon={<Pencil className="size-4" />} onClick={() => setEditing({ record: r.record })} />
              )}
              <IconButton label={`Change history for ${r.employee.name}`} icon={<History className="size-4" />} onClick={() => setHistoryFor(r.record!)} />
            </div>
          ) : !allowed.add ? null : (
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
      {bulkOpen && (
        <BulkAttendanceDrawer
          date={date}
          employees={unrecorded}
          shiftFor={shiftFor}
          onClose={() => setBulkOpen(false)}
          onSave={saveBulk}
        />
      )}
      {importOpen && today && (
        <ImportAttendanceDrawer
          date={isFuture ? today : date}
          today={today}
          employees={team}
          records={records}
          shiftFor={shiftFor}
          onClose={() => setImportOpen(false)}
          onSave={(added) => saveBulk(added, "imported")}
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