"use client";

import { useState } from "react";
import { Alert, Button, useApp } from "@/components";
import { formatDay, nowLocal } from "@/lib/utils/dates";
import { cn } from "@/lib/utils";
import {
  ATTENDANCE_STATUSES,
  NO_WORK_STATUSES,
  formatDuration,
  spanMinutes,
  suggestStatus,
  workedMinutes,
  type AttendanceRecord,
  type AttendanceStatus,
  type Employee,
} from "@/lib/attendance";
import { Drawer } from "../ui/Drawer";

interface Line {
  employee: Employee;
  /** Planned shift start, used to suggest "Late" */
  shiftStart?: string;
  include: boolean;
  status: AttendanceStatus;
  /** True once the user picks a status by hand; until then it follows the times */
  statusPicked: boolean;
  clockIn: string;
  clockOut: string;
  breakMin: string;
}

interface BulkAttendanceDrawerProps {
  date: string;
  /** Active employees with no attendance on this date yet */
  employees: Employee[];
  shiftFor: (employeeId: string, date: string) => { start: string; end: string } | undefined;
  onClose: () => void;
  onSave: (records: AttendanceRecord[]) => void;
}

const inputCls =
  "h-9 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-2 text-sm disabled:bg-gray-100 disabled:text-muted";

/**
 * Record attendance for many employees at once for one day.
 * Everyone scheduled starts ticked with their shift times; untick anyone to skip them.
 * Render it only while open so it starts fresh each time.
 */
export function BulkAttendanceDrawer({ date, employees, shiftFor, onClose, onSave }: BulkAttendanceDrawerProps) {
  const { user, shops } = useApp();
  const [lines, setLines] = useState<Line[]>(() =>
    employees.map((employee) => {
      const shift = shiftFor(employee.id, date);
      return {
        employee,
        shiftStart: shift?.start,
        // People with a day off start unticked
        include: !!shift,
        status: "Present",
        statusPicked: false,
        clockIn: shift?.start ?? "",
        clockOut: shift?.end ?? "",
        breakMin: "60",
      };
    }),
  );
  const [all, setAll] = useState({ status: "" as "" | AttendanceStatus, clockIn: "", clockOut: "", breakMin: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  // "" = all shops. Only the employees of the chosen shop are shown and saved.
  const [shopFilter, setShopFilter] = useState("");
  const shopOptions = shops.filter((s) => employees.some((e) => e.shopId === s.id));
  const inShop = (l: Line) => !shopFilter || l.employee.shopId === shopFilter;

  /** Status follows the times (like the single form) until picked by hand. */
  function withStatus(l: Line): Line {
    if (l.statusPicked) return l;
    const worked = workedMinutes({ clockIn: l.clockIn || undefined, clockOut: l.clockOut || undefined, breakMinutes: Number(l.breakMin) || 0 });
    return { ...l, status: suggestStatus(l.clockIn || undefined, worked, l.shiftStart) };
  }

  function update(i: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l, j) => (j === i ? withStatus({ ...l, ...patch }) : l)));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[lines[i].employee.id];
      return next;
    });
  }

  const shown = lines.filter(inShop);
  const included = shown.filter((l) => l.include);
  const allTicked = shown.length > 0 && included.length === shown.length;

  /** Copy the "apply to ticked" values onto every ticked line (empty boxes are left alone). */
  function applyToTicked() {
    setLines((prev) =>
      prev.map((l) => {
        if (!l.include || !inShop(l)) return l;
        const next: Line = {
          ...l,
          clockIn: all.clockIn || l.clockIn,
          clockOut: all.clockOut || l.clockOut,
          breakMin: all.breakMin || l.breakMin,
        };
        return all.status ? { ...next, status: all.status, statusPicked: true } : withStatus(next);
      }),
    );
    setErrors({});
  }

  function save() {
    const found: Record<string, string> = {};
    for (const l of included) {
      if (NO_WORK_STATUSES.includes(l.status)) continue;
      const brk = Number(l.breakMin) || 0;
      if (!l.clockIn) found[l.employee.id] = "Enter the clock-in time.";
      else if (brk < 0 || brk > 240) found[l.employee.id] = "Break must be between 0 and 240 minutes.";
      else if (l.clockOut && brk >= spanMinutes(l.clockIn, l.clockOut))
        found[l.employee.id] = "The break is longer than the time worked.";
    }
    if (included.length === 0) found._ = "Tick at least one employee.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const stamp = String(Date.now()).slice(-5);
    const at = nowLocal();
    const records: AttendanceRecord[] = included.map((l, i) => {
      const noWork = NO_WORK_STATUSES.includes(l.status);
      return {
        id: `ATT-B${stamp}${String(i + 1).padStart(2, "0")}`,
        employeeId: l.employee.id,
        businessId: l.employee.businessId,
        shopId: l.employee.shopId,
        date,
        clockIn: noWork ? undefined : l.clockIn || undefined,
        clockOut: noWork ? undefined : l.clockOut || undefined,
        breakMinutes: noWork ? 0 : Number(l.breakMin) || 0,
        status: l.status,
        // Same rule as a single record: hours wait for a manager's approval
        approval: "Pending",
        submittedBy: user.fullName,
        history: [{ at, by: user.fullName, change: "Record created (bulk entry)" }],
      };
    });
    // TODO: POST /api/attendance/bulk/ (the API must also reject duplicates for the same employee and day)
    onSave(records);
  }

  const errorCount = Object.keys(errors).filter((k) => k !== "_").length;

  return (
    <Drawer
      open
      wide
      onClose={onClose}
      title="Bulk attendance"
      description={`Record attendance for several employees on ${formatDay(date)}. Everyone scheduled starts ticked with their shift times.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={included.length === 0}>
            Save {included.length} {included.length === 1 ? "record" : "records"}
          </Button>
        </>
      }
    >
      {employees.length === 0 ? (
        <Alert>Everyone already has attendance on this day.</Alert>
      ) : (
        <div className="flex flex-col gap-4">
          {errors._ && <Alert tone="danger">{errors._}</Alert>}
          {errorCount > 0 && (
            <Alert tone="danger">Please fix {errorCount === 1 ? "1 employee" : `${errorCount} employees`} marked in red.</Alert>
          )}

          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink-2">
            Business / Shop
            <select
              className="h-10 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
              value={shopFilter}
              onChange={(e) => {
                setShopFilter(e.target.value);
                setErrors({});
              }}
            >
              <option value="">All shops ({lines.length} employees)</option>
              {shopOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({lines.filter((l) => l.employee.shopId === s.id).length})
                </option>
              ))}
            </select>
          </label>

          {/* Fill the same values for every ticked employee */}
          <div className="rounded-xl border border-line bg-gray-50 p-3">
            <p className="m-0 mb-2 text-[13px] font-semibold text-ink-2">Apply to all ticked</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.3fr_1fr_1fr_0.8fr_auto] sm:items-end">
              <label className="flex flex-col gap-1 text-xs text-muted">
                Status
                <select className={inputCls} value={all.status} onChange={(e) => setAll((a) => ({ ...a, status: e.target.value as AttendanceStatus | "" }))}>
                  <option value="">From the times</option>
                  {ATTENDANCE_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted">
                Clock-in
                <input type="time" className={inputCls} value={all.clockIn} onChange={(e) => setAll((a) => ({ ...a, clockIn: e.target.value }))} />
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted">
                Clock-out
                <input type="time" className={inputCls} value={all.clockOut} onChange={(e) => setAll((a) => ({ ...a, clockOut: e.target.value }))} />
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted">
                Break (min)
                <input type="number" min={0} max={240} inputMode="numeric" className={inputCls} value={all.breakMin} onChange={(e) => setAll((a) => ({ ...a, breakMin: e.target.value }))} />
              </label>
              <Button variant="secondary" size="sm" onClick={applyToTicked} className="col-span-2 sm:col-span-1">
                Apply
              </Button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={allTicked}
              onChange={(e) => setLines((prev) => prev.map((l) => (inShop(l) ? { ...l, include: e.target.checked } : l)))}
            />
            Select all ({included.length} of {shown.length} ticked)
          </label>

          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {lines.map((l, i) => {
              if (!inShop(l)) return null;
              const noWork = NO_WORK_STATUSES.includes(l.status);
              const worked = workedMinutes({ clockIn: l.clockIn || undefined, clockOut: l.clockOut || undefined, breakMinutes: Number(l.breakMin) || 0 });
              const error = errors[l.employee.id];
              return (
                <li
                  key={l.employee.id}
                  className={cn(
                    "rounded-xl border p-3",
                    error ? "border-red-300 bg-red-50/40" : "border-line",
                    !l.include && "opacity-60",
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      aria-label={`Include ${l.employee.name}`}
                      className="size-4 shrink-0 accent-brand"
                      checked={l.include}
                      onChange={(e) => update(i, { include: e.target.checked })}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate text-sm font-semibold">{l.employee.name}</p>
                      <p className="m-0 truncate text-xs text-muted">
                        {l.employee.shareCode} · {shops.find((s) => s.id === l.employee.shopId)?.name}
                        {" · "}
                        {l.shiftStart ? `Shift ${l.shiftStart}–${shiftFor(l.employee.id, date)?.end}` : "Day off"}
                      </p>
                    </div>
                    <select
                      aria-label={`Status for ${l.employee.name}`}
                      className={cn(inputCls, "w-32 shrink-0")}
                      disabled={!l.include}
                      value={l.status}
                      onChange={(e) => update(i, { status: e.target.value as AttendanceStatus, statusPicked: true })}
                    >
                      {ATTENDANCE_STATUSES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  {l.include && !noWork && (
                    <div className="mt-2.5 grid grid-cols-3 gap-2 pl-6.5 sm:grid-cols-[1fr_1fr_0.8fr_auto] sm:items-end">
                      <label className="flex flex-col gap-1 text-xs text-muted">
                        Clock-in
                        <input type="time" className={inputCls} value={l.clockIn} onChange={(e) => update(i, { clockIn: e.target.value })} />
                      </label>
                      <label className="flex flex-col gap-1 text-xs text-muted">
                        Clock-out
                        <input type="time" className={inputCls} value={l.clockOut} onChange={(e) => update(i, { clockOut: e.target.value })} />
                      </label>
                      <label className="flex flex-col gap-1 text-xs text-muted">
                        Break
                        <input
                          type="number"
                          min={0}
                          max={240}
                          inputMode="numeric"
                          className={inputCls}
                          value={l.breakMin}
                          onChange={(e) => update(i, { breakMin: e.target.value })}
                        />
                      </label>
                      <p className="col-span-3 m-0 whitespace-nowrap pb-2 text-xs text-muted sm:col-span-1">
                        {l.clockOut ? `Worked ${formatDuration(worked)}` : "Still working"}
                      </p>
                    </div>
                  )}
                  {error && <p className="m-0 mt-2 pl-6.5 text-xs font-medium text-red-700">{error}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Drawer>
  );
}
