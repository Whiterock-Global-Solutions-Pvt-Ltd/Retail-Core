"use client";

import { useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Copy, Plus } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  CalculatedField,
  Card,
  CellStack,
  DataTable,
  Modal,
  SelectField,
  StatCard,
  StatGrid,
  TextField,
  useApp,
  type Column,
  type Tone,
} from "@/components";
import { cn } from "@/lib/utils";
import { addDays, formatDay, mondayOf } from "@/lib/dates";
import { useToday } from "@/lib/use-today";
import { formatDuration, inScope, spanMinutes, type Employee, type HolidayRecord, type RotaShift, type ShiftStatus } from "@/lib/attendance";

const SHIFT_TONE: Record<ShiftStatus, Tone> = { Scheduled: "info", Completed: "success", Missed: "danger", Cancelled: "neutral" };
const SHIFT_STATUSES: ShiftStatus[] = ["Scheduled", "Completed", "Missed", "Cancelled"];

/** Scheduled working time of a shift: (end − start) − break. Cancelled shifts count as 0. */
const shiftMinutes = (s: RotaShift) => (s.status === "Cancelled" ? 0 : Math.max(0, spanMinutes(s.start, s.end) - s.breakMinutes));

interface WeeklyRotaProps {
  employees: Employee[];
  initialShifts: RotaShift[];
  holidays: HolidayRecord[];
}

export function WeeklyRota({ employees, initialShifts, holidays }: WeeklyRotaProps) {
  const today = useToday();
  const { businessId, shopId, user } = useApp();
  const [pickedWeek, setPickedWeek] = useState("");
  const weekStart = pickedWeek || (today ? mondayOf(today) : "");
  const [shifts, setShifts] = useState(initialShifts);
  const [editing, setEditing] = useState<{ shift?: RotaShift; employeeId?: string; date?: string } | null>(null);
  const [flash, setFlash] = useState("");

  if (!weekStart) {
    return <Card><p className="text-sm text-muted">Loading this week&apos;s rota…</p></Card>;
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const team = employees.filter((e) => e.status === "Active" && inScope(e, businessId, shopId));
  const weekShifts = shifts.filter((s) => s.weekStart === weekStart && team.some((e) => e.id === s.employeeId));

  const onLeave = (employeeId: string, date: string) =>
    holidays.find((h) => h.employeeId === employeeId && h.status !== "Rejected" && date >= h.startDate && date <= h.endDate);

  const totalMinutes = weekShifts.reduce((s, x) => s + shiftMinutes(x), 0);
  const scheduledPeople = new Set(weekShifts.filter((s) => s.status !== "Cancelled").map((s) => s.employeeId)).size;

  function copyPreviousWeek() {
    const prevStart = addDays(weekStart, -7);
    const toAdd: RotaShift[] = [];
    for (const s of shifts.filter((x) => x.weekStart === prevStart && x.status !== "Cancelled")) {
      if (!team.some((e) => e.id === s.employeeId)) continue;
      const date = addDays(s.date, 7);
      const exists = shifts.some((x) => x.employeeId === s.employeeId && x.date === date);
      if (exists || onLeave(s.employeeId, date)) continue;
      toAdd.push({ ...s, id: `ROT-C${weekStart.replaceAll("-", "")}-${toAdd.length + 1}`, weekStart, date, status: "Scheduled", assignedBy: user.fullName });
    }
    // TODO: POST /api/rota/copy-week/ { from: prevStart, to: weekStart }
    setShifts((prev) => [...prev, ...toAdd]);
    setFlash(toAdd.length ? `${toAdd.length} shifts copied from the previous week.` : "Nothing to copy. Every day already has a shift or the previous week is empty.");
  }

  function save(shift: RotaShift, isNew: boolean) {
    // TODO: POST /api/rota/ or PUT /api/rota/{id}/
    setShifts((prev) => (isNew ? [...prev, shift] : prev.map((s) => (s.id === shift.id ? shift : s))));
    setEditing(null);
    setFlash(isNew ? "Shift added." : "Shift updated.");
  }

  function remove(shift: RotaShift) {
    // TODO: DELETE /api/rota/{id}/
    setShifts((prev) => prev.filter((s) => s.id !== shift.id));
    setEditing(null);
    setFlash("Shift removed.");
  }

  const columns: Column<Employee>[] = [
    { key: "employee", header: "Employee", cell: (e) => <CellStack primary={e.name} secondary={`${e.shareCode} · ${e.role}`} /> },
    ...days.map(
      (day): Column<Employee> => ({
        key: day,
        header: formatDay(day),
        cell: (e) => {
          const shift = weekShifts.find((s) => s.employeeId === e.id && s.date === day);
          const leave = onLeave(e.id, day);
          if (shift) {
            return (
              <button
                type="button"
                onClick={() => setEditing({ shift })}
                className={cn(
                  "flex w-full flex-col items-start gap-1 rounded-lg border px-2 py-1.5 text-left text-xs hover:border-brand",
                  shift.status === "Cancelled" ? "border-dashed border-line text-muted line-through" : "border-line bg-surface",
                )}
                aria-label={`Edit shift for ${e.name} on ${formatDay(day)}`}
              >
                <span className="font-semibold tabular-nums">
                  {shift.start}–{shift.end}
                </span>
                <Badge tone={SHIFT_TONE[shift.status]}>{shift.status}</Badge>
              </button>
            );
          }
          if (leave) return <Badge tone="info">{leave.status === "Pending" ? "Leave requested" : "On leave"}</Badge>;
          const past = !!today && day < today;
          return past ? (
            <span className="text-xs text-muted">—</span>
          ) : (
            <button
              type="button"
              onClick={() => setEditing({ employeeId: e.id, date: day })}
              className="flex h-12 w-full items-center justify-center rounded-lg border border-dashed border-line text-muted hover:border-brand hover:text-brand"
              aria-label={`Add shift for ${e.name} on ${formatDay(day)}`}
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          );
        },
      }),
    ),
    {
      key: "total",
      header: "Total",
      align: "right",
      cell: (e) => (
        <span className="font-semibold">
          {formatDuration(weekShifts.filter((s) => s.employeeId === e.id).reduce((sum, s) => sum + shiftMinutes(s), 0))}
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" icon={<ChevronLeft className="size-4" aria-hidden="true" />} onClick={() => setPickedWeek(addDays(weekStart, -7))}>
          Previous week
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setPickedWeek(addDays(weekStart, 7))}>
          Next week <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
        {today && weekStart !== mondayOf(today) && (
          <Button variant="ghost" size="sm" onClick={() => setPickedWeek("")}>
            This week
          </Button>
        )}
        <span className="text-sm font-semibold">
          Week starting {formatDay(weekStart)} – {formatDay(days[6])}
        </span>
        <Button variant="secondary" size="sm" className="ml-auto" icon={<Copy className="size-4" aria-hidden="true" />} onClick={copyPreviousWeek}>
          Copy previous week
        </Button>
      </div>

      <StatGrid>
        <StatCard label="Shifts this week" value={weekShifts.filter((s) => s.status !== "Cancelled").length} />
        <StatCard label="Scheduled hours" value={formatDuration(totalMinutes)} />
        <StatCard label="Staff scheduled" value={`${scheduledPeople} / ${team.length}`} />
        <StatCard label="Missed shifts" value={weekShifts.filter((s) => s.status === "Missed").length} tone="danger" />
      </StatGrid>

      {flash && <Alert tone="success">{flash}</Alert>}

      <DataTable
        columns={columns}
        rows={team}
        getRowId={(e) => e.id}
        minWidth={1250}
        emptyMessage="No employees in the selected business or shop."
        footer={
          <p className="border-t border-line px-4 py-3 text-[13px] text-muted">
            Click a shift to change it, or <Plus className="inline size-3.5" aria-label="plus" /> to add one. Hours = (end − start) − break.
          </p>
        }
      />

      {editing && (
        <ShiftModal
          team={team}
          shifts={shifts}
          shift={editing.shift}
          employeeId={editing.employeeId}
          date={editing.date ?? weekStart}
          weekDays={days}
          userName={user.fullName}
          onClose={() => setEditing(null)}
          onSave={save}
          onDelete={remove}
        />
      )}
    </>
  );
}

interface ShiftModalProps {
  team: Employee[];
  shifts: RotaShift[];
  shift?: RotaShift;
  employeeId?: string;
  date: string;
  weekDays: string[];
  userName: string;
  onClose: () => void;
  onSave: (shift: RotaShift, isNew: boolean) => void;
  onDelete: (shift: RotaShift) => void;
}

function ShiftModal({ team, shifts, shift, weekDays, userName, onClose, onSave, onDelete, ...preset }: ShiftModalProps) {
  const isEdit = shift !== undefined;
  const preEmployee = team.find((e) => e.id === (shift?.employeeId ?? preset.employeeId));
  const [employeeId, setEmployeeId] = useState(preEmployee?.id ?? "");
  const [date, setDate] = useState(shift?.date ?? preset.date);
  const [start, setStart] = useState(shift?.start ?? preEmployee?.shiftStart ?? "08:00");
  const [end, setEnd] = useState(shift?.end ?? preEmployee?.shiftEnd ?? "17:00");
  const [breakMin, setBreakMin] = useState(String(shift?.breakMinutes ?? 60));
  const [status, setStatus] = useState<ShiftStatus>(shift?.status ?? "Scheduled");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const employee = team.find((e) => e.id === employeeId);
  const breakMinutes = Number(breakMin) || 0;
  const scheduled = start && end ? Math.max(0, spanMinutes(start, end) - breakMinutes) : 0;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!employee) found.employee = "Select the employee.";
    if (!start) found.start = "Enter the start time.";
    if (!end) found.end = "Enter the end time.";
    else if (start === end) found.end = "End time must be different from the start time.";
    if (start && end && breakMinutes >= spanMinutes(start, end)) found.breakMin = "The break is longer than the shift.";
    // One shift per employee per day
    if (shifts.some((s) => s.employeeId === employeeId && s.date === date && s.id !== shift?.id)) {
      found.date = `${employee?.name} already has a shift on ${formatDay(date)}.`;
    }
    setErrors(found);
    if (Object.keys(found).length > 0 || !employee) return;

    onSave(
      {
        id: shift?.id ?? `ROT-N${String(Date.now()).slice(-5)}`,
        employeeId: employee.id,
        businessId: employee.businessId,
        shopId: employee.shopId,
        weekStart: mondayOf(date),
        date,
        start,
        end,
        breakMinutes,
        status,
        assignedBy: shift?.assignedBy ?? userName,
      },
      !isEdit,
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? `Edit shift ${shift.id}` : "Add shift"}
      description={isEdit ? `Assigned by ${shift.assignedBy}` : `Assigned by ${userName}`}
      footer={
        <>
          {isEdit && (
            <Button variant="danger" className="mr-auto" onClick={() => onDelete(shift)}>
              Remove shift
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="shift-form">
            {isEdit ? "Save shift" : "Add shift"}
          </Button>
        </>
      }
    >
      <form id="shift-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Employee"
          name="employee"
          required
          full
          disabled={isEdit}
          placeholder="Select employee"
          value={employeeId}
          onChange={(e) => {
            setEmployeeId(e.target.value);
            const picked = team.find((x) => x.id === e.target.value);
            if (picked && !isEdit) {
              setStart(picked.shiftStart);
              setEnd(picked.shiftEnd);
            }
          }}
          options={team.map((e) => ({ value: e.id, label: `${e.name} · ${e.shareCode}` }))}
          error={errors.employee}
        />
        <SelectField
          label="Shift date"
          name="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          options={(weekDays.includes(date) ? weekDays : [date, ...weekDays]).map((d) => ({ value: d, label: formatDay(d) }))}
          error={errors.date}
        />
        <SelectField label="Shift status" name="status" value={status} onChange={(e) => setStatus(e.target.value as ShiftStatus)} options={SHIFT_STATUSES} />
        <TextField label="Shift start time" name="start" type="time" required value={start} onChange={(e) => setStart(e.target.value)} error={errors.start} />
        <TextField label="Shift end time" name="end" type="time" required value={end} onChange={(e) => setEnd(e.target.value)} error={errors.end} />
        <TextField
          label="Break duration (minutes)"
          name="break"
          type="number"
          min={0}
          value={breakMin}
          onChange={(e) => setBreakMin(e.target.value)}
          error={errors.breakMin}
        />
        <CalculatedField label="Total scheduled hours" value={formatDuration(scheduled)} hint="(End − start) − break" />
      </form>
    </Modal>
  );
}