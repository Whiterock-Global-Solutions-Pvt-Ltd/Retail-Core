"use client";

import { useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Copy, Plus } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  CalculatedField,
  Card,
  Modal,
  SelectField,
  StatCard,
  StatGrid,
  TextField,
  useApp,
  type Tone,
} from "@/components";
import { cn } from "@/lib/utils";
import { addDays, formatDay, mondayOf } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
import { formatDuration, inScope, spanMinutes, type Employee, type HolidayRecord, type RotaShift, type ShiftStatus } from "@/lib/attendance";
import { Drawer } from "../ui/Drawer";

import { companyHolidayOn, type CompanyHoliday } from "@/lib/attendance/company-holidays";
const SHIFT_TONE: Record<ShiftStatus, Tone> = { Scheduled: "info", Completed: "success", Missed: "danger", Cancelled: "neutral" };
/** Small status dot used when the columns are too narrow for the label. */
const SHIFT_DOT: Record<ShiftStatus, string> = {
  Scheduled: "bg-brand",
  Completed: "bg-green-600",
  Missed: "bg-red-600",
  Cancelled: "bg-gray-400",
};
const SHIFT_STATUSES: ShiftStatus[] = ["Scheduled", "Completed", "Missed", "Cancelled"];

/** Scheduled working time of a shift: (end − start) − break. Cancelled shifts count as 0. */
const shiftMinutes = (s: RotaShift) => (s.status === "Cancelled" ? 0 : Math.max(0, spanMinutes(s.start, s.end) - s.breakMinutes));

interface WeeklyRotaProps {
  employees: Employee[];
  initialShifts: RotaShift[];
  holidays: HolidayRecord[];
  /** Public holidays and shop closures */
  companyHolidays: CompanyHoliday[];
}

export function WeeklyRota({ employees, initialShifts, holidays, companyHolidays }: WeeklyRotaProps) {
  const today = useToday();
  const { businessId, shopId, shops, user, access } = useApp();
  const allowed = access("attendance.rota");
  const [pickedWeek, setPickedWeek] = useState("");
  const weekStart = pickedWeek || (today ? mondayOf(today) : "");
  const [shifts, setShifts] = useState(initialShifts);
  const [editing, setEditing] = useState<{ shift?: RotaShift; employeeId?: string; date?: string } | null>(null);
  const [flash, setFlash] = useState("");
  const [shopFilter, setShopFilter] = useState("all");

  if (!weekStart) {
    return <Card><p className="text-sm text-muted">Loading this week&apos;s rota…</p></Card>;
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const scopedTeam = employees.filter((e) => e.status === "Active" && inScope(e, businessId, shopId));
  // Business / Shop filter: the rota, totals and "Copy previous week" follow it
  const team = scopedTeam.filter((e) => shopFilter === "all" || e.shopId === shopFilter);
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
      const shopOf = employees.find((e) => e.id === s.employeeId)?.shopId ?? "";
      if (exists || onLeave(s.employeeId, date) || companyHolidayOn(companyHolidays, shopOf, date)) continue;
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

  const totalFor = (e: Employee) =>
    formatDuration(weekShifts.filter((s) => s.employeeId === e.id).reduce((sum, s) => sum + shiftMinutes(s), 0));

  /** One day for one employee: the shift (click to edit), leave, "—" for past days, or + to add. */
  function dayCell(e: Employee, day: string, wide = false) {
    const shift = weekShifts.find((s) => s.employeeId === e.id && s.date === day);
    const leave = onLeave(e.id, day);
    if (shift) {
      return (
        <button
          type="button"
          onClick={() => setEditing({ shift })}
          disabled={!allowed.edit}
          title={`${shift.start}–${shift.end} · ${shift.status}`}
          className={cn(
            "flex w-full min-w-0 rounded-lg border px-1.5 py-1.5 text-left text-xs enabled:hover:border-brand",
            wide ? "items-center justify-between gap-2" : "flex-col items-start gap-1",
            shift.status === "Cancelled" ? "border-dashed border-line text-muted line-through" : "border-line bg-surface",
          )}
          aria-label={`Edit shift for ${e.name} on ${formatDay(day)}`}
        >
          {/* Start and end wrap onto two lines when the column is narrow */}
          <span className="flex flex-wrap font-semibold tabular-nums leading-tight">
            <span>{shift.start}–</span>
            <span>{shift.end}</span>
          </span>
          {wide ? (
            <Badge tone={SHIFT_TONE[shift.status]}>{shift.status}</Badge>
          ) : (
            <>
              {/* Full label on wide screens, a coloured dot when the columns are narrow */}
              <span className="hidden xl:block">
                <Badge tone={SHIFT_TONE[shift.status]}>{shift.status}</Badge>
              </span>
              <span className={cn("size-2 rounded-full xl:hidden", SHIFT_DOT[shift.status])} aria-hidden="true" />
              <span className="sr-only xl:hidden">{shift.status}</span>
            </>
          )}
        </button>
      );
    }
    if (leave) return <Badge tone="info">{leave.status === "Pending" ? "Leave asked" : "On leave"}</Badge>;
    const closed = companyHolidayOn(companyHolidays, e.shopId, day);
    if (closed)
      return (
        <span title={`${closed.name} (${closed.kind.toLowerCase()})`}>
          <Badge tone="warning">Holiday</Badge>
        </span>
      );
    const past = !!today && day < today;
    return past || !allowed.add ? (
      <span className="text-xs text-muted">—</span>
    ) : (
      <button
        type="button"
        onClick={() => setEditing({ employeeId: e.id, date: day })}
        className={cn(
          "flex w-full items-center justify-center rounded-lg border border-dashed border-line text-muted hover:border-brand hover:text-brand",
          wide ? "h-9" : "h-12",
        )}
        aria-label={`Add shift for ${e.name} on ${formatDay(day)}`}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    );
  }

  // ["Mon", "23", "Nov"] for each day, for the short column headers
  const dayNames = days.map((d) => formatDay(d).split(" "));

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
        <select
          aria-label="Business / Shop"
          value={shopFilter}
          onChange={(e) => setShopFilter(e.target.value)}
          className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink sm:ml-auto"
        >
          <option value="all">All shops</option>
          {shops
            .filter((s) => scopedTeam.some((e) => e.shopId === s.id))
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </select>
        {allowed.add && (
          <Button variant="secondary" size="sm" icon={<Copy className="size-4" aria-hidden="true" />} onClick={copyPreviousWeek}>
            Copy previous week
          </Button>
        )}
      </div>
      
      {flash && <Alert tone="success">{flash}</Alert>}

      <Card padded={false} className="gap-0 overflow-hidden">
        {team.length === 0 ? (
          <p className="m-0 px-4 py-12 text-center text-sm text-muted">No employees in the selected business or shop.</p>
        ) : (
          <>
            {/* Medium screens and up: the whole week fits the width, no sideways scrolling */}
            <table className="hidden w-full table-fixed border-collapse text-sm md:table">
              <colgroup>
                <col className="w-36 lg:w-40 xl:w-48" />
                {days.map((d) => (
                  <col key={d} />
                ))}
                <col className="w-16 xl:w-20" />
              </colgroup>
              <thead>
                <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="px-3 py-3 font-semibold">Employee</th>
                  {days.map((d, i) => (
                    <th
                      key={d}
                      scope="col"
                      className={cn("px-1.5 py-2 font-semibold", d === today && "bg-brand/10 text-brand")}
                    >
                      <span className="block">{dayNames[i][0]}</span>
                      <span className="block whitespace-nowrap text-[11px] font-medium normal-case">
                        {dayNames[i][1]} {dayNames[i][2]}
                      </span>
                    </th>
                  ))}
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {team.map((e) => (
                  <tr key={e.id} className="border-t border-line align-middle">
                    <td className="px-3 py-2.5">
                      <p className="m-0 truncate font-medium" title={e.name}>{e.name}</p>
                      <p className="m-0 truncate text-xs text-muted" title={`${e.shareCode} · ${e.role}`}>
                        {e.shareCode} · {e.role}
                      </p>
                    </td>
                    {days.map((d) => (
                      <td key={d} className={cn("px-1 py-2", d === today && "bg-brand/5")}>
                        {dayCell(e, d)}
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{totalFor(e)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Phones: one card per employee, days listed down the card */}
            <ul className="m-0 flex list-none flex-col divide-y divide-line p-0 md:hidden">
              {team.map((e) => (
                <li key={e.id} className="px-4 py-3">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="m-0 truncate font-medium">{e.name}</p>
                      <p className="m-0 truncate text-xs text-muted">
                        {e.shareCode} · {e.role}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{totalFor(e)}</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {days.map((d, i) => (
                      <div key={d} className="grid grid-cols-[4.5rem_1fr] items-center gap-2">
                        <span className={cn("text-xs", d === today ? "font-semibold text-brand" : "text-muted")}>
                          {dayNames[i][0]} {dayNames[i][1]}
                        </span>
                        {dayCell(e, d, true)}
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line px-4 py-3 text-[13px] text-muted">
          <p className="m-0">
            Click a shift to change it, or <Plus className="inline size-3.5" aria-label="plus" /> to add one. Hours = (end − start) − break.
          </p>
          {/* Colour key for the dots shown on narrower screens */}
          <span className="hidden items-center gap-3 md:flex xl:hidden">
            {SHIFT_STATUSES.map((st) => (
              <span key={st} className="inline-flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", SHIFT_DOT[st])} aria-hidden="true" />
                {st}
              </span>
            ))}
          </span>
        </div>
      </Card>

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
    <Drawer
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
    </Drawer>
  );
}