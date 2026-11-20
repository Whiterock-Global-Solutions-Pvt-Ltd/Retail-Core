"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, CalculatedField, Modal, SelectField, TextAreaField, TextField, useApp } from "@/components";
import { formatDay, nowLocal } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
import {
  ATTENDANCE_STATUSES,
  NO_WORK_STATUSES,
  describeChanges,
  formatDuration,
  overtimeMinutes,
  spanMinutes,
  suggestStatus,
  workedMinutes,
  type AttendanceRecord,
  type AttendanceStatus,
  type Employee,
} from "@/lib/attendance";
import { Drawer } from "../ui/Drawer";

interface AttendanceFormModalProps {
  /** Employees that can be picked (active, in the selected business/shop) */
  employees: Employee[];
  /** All records, used to stop duplicates */
  records: AttendanceRecord[];
  /** The record to edit. Leave out to add a new one. */
  record?: AttendanceRecord;
  /** Pre-selected employee and date for a new record */
  employeeId?: string;
  date: string;
  /** Planned shift start for an employee on a date (from the rota), used to detect "Late" */
  shiftStartFor: (employeeId: string, date: string) => string | undefined;
  onClose: () => void;
  onSave: (record: AttendanceRecord, isNew: boolean) => void;
}

/**
 * Add or edit one attendance record.
 * Render it only while open ({open && <AttendanceFormModal …/>}) so it starts fresh each time.
 */
export function AttendanceFormModal(props: AttendanceFormModalProps) {
  const { employees, records, record, shiftStartFor, onClose, onSave } = props;
  const isEdit = record !== undefined;
  const { user, businesses, shops } = useApp();
  const today = useToday();

  const [employeeId, setEmployeeId] = useState(record?.employeeId ?? props.employeeId ?? "");
  const [date, setDate] = useState(record?.date ?? props.date);
  const [clockIn, setClockIn] = useState(record?.clockIn ?? "");
  const [clockOut, setClockOut] = useState(record?.clockOut ?? "");
  const [breakMin, setBreakMin] = useState(String(record?.breakMinutes ?? 60));
  // In edit mode keep the saved status. For new records follow the suggestion until the user picks one.
  const [chosenStatus, setChosenStatus] = useState<AttendanceStatus | null>(record?.status ?? null);
  const [notes, setNotes] = useState(record?.notes ?? "");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const employee = employees.find((e) => e.id === employeeId);
  const shiftStart = employeeId ? shiftStartFor(employeeId, date) : undefined;
  const breakMinutes = Number(breakMin) || 0;
  const worked = workedMinutes({ clockIn: clockIn || undefined, clockOut: clockOut || undefined, breakMinutes });
  const overtime = overtimeMinutes(worked);
  const suggested = suggestStatus(clockIn || undefined, worked, shiftStart);
  const status = chosenStatus ?? suggested;
  const noWork = NO_WORK_STATUSES.includes(status);

  function now() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found: Record<string, string> = {};

    if (!employee) found.employee = "Select the employee.";
    if (!date) found.date = "Enter the date.";
    else if (today && date > today) found.date = "You can't record attendance for a future date.";
    // Rule: no duplicate attendance for the same employee and day
    const duplicate = records.find((r) => r.employeeId === employeeId && r.date === date && r.id !== record?.id);
    if (duplicate) found.date = `${employee?.name ?? "This employee"} already has attendance on ${formatDay(date)} (${duplicate.id}). Edit that record instead.`;

    if (!noWork) {
      if (!clockIn) found.clockIn = "Enter the clock-in time.";
      if (breakMinutes < 0 || breakMinutes > 240) found.breakMin = "Break must be between 0 and 240 minutes.";
      else if (clockIn && clockOut && breakMinutes >= spanMinutes(clockIn, clockOut)) {
        found.breakMin = "The break can't be longer than the time between clock-in and clock-out.";
      }
    }
    // Rule: edits are recorded in the audit history, with a reason
    if (isEdit && !reason.trim()) found.reason = "Say why you are changing this record. It is saved in the audit history.";

    setErrors(found);
    if (Object.keys(found).length > 0 || !employee) return;

    const saved: AttendanceRecord = {
      id: record?.id ?? `ATT-N${String(Date.now()).slice(-5)}`,
      employeeId: employee.id,
      businessId: employee.businessId,
      shopId: employee.shopId,
      date,
      clockIn: noWork ? undefined : clockIn || undefined,
      clockOut: noWork ? undefined : clockOut || undefined,
      breakMinutes: noWork ? 0 : breakMinutes,
      status,
      // Rule: managers approve submitted hours, so every new or edited record waits for approval
      approval: "Pending",
      notes: notes.trim() || undefined,
      submittedBy: record?.submittedBy ?? user.fullName,
      history: record?.history ?? [],
    };

    const change = isEdit
      ? `${describeChanges(record, saved) || "No field changes"}. Reason: ${reason.trim()}${
          record.approval === "Approved" ? " (was approved, sent for approval again)" : ""
        }`
      : "Record created";
    saved.history = [...saved.history, { at: nowLocal(), by: user.fullName, change }];

    // TODO: POST /api/attendance/ or PUT /api/attendance/{id}/ (the API must also check for duplicates)
    onSave(saved, !isEdit);
  }

  const businessName = employee ? businesses.find((b) => b.id === employee.businessId)?.name : undefined;
  const shopName = employee ? shops.find((s) => s.id === employee.shopId)?.name : undefined;

  return (
    <Drawer
      open
      onClose={onClose}
      title={isEdit ? `Edit attendance ${record.id}` : "Record attendance"}
      description="Working hours and overtime are calculated for you."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="attendance-form">
            {isEdit ? "Save changes" : "Save attendance"}
          </Button>
        </>
      }
    >
      {isEdit && record.approval === "Approved" && (
        <Alert tone="warning">This record is already approved. Saving a change sends it back for approval.</Alert>
      )}
      <form id="attendance-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Employee"
          name="employee"
          required
          full
          placeholder="Select employee"
          disabled={isEdit}
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          options={employees.map((e) => ({ value: e.id, label: `${e.name} · ${e.shareCode}` }))}
          hint={employee ? `Share code ${employee.shareCode} · ${businessName} · ${shopName}` : undefined}
          error={errors.employee}
        />
        <TextField
          label="Attendance date"
          name="date"
          type="date"
          required
          max={today || undefined}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          error={errors.date}
        />
        <SelectField
          label="Attendance status"
          name="status"
          value={status}
          onChange={(e) => setChosenStatus(e.target.value as AttendanceStatus)}
          options={ATTENDANCE_STATUSES}
          hint={chosenStatus === null ? `Suggested from the times${shiftStart ? ` (shift starts ${shiftStart})` : ""}` : undefined}
        />
        <TextField
          label="Clock-in time"
          name="clock_in"
          type="time"
          required={!noWork}
          disabled={noWork}
          value={noWork ? "" : clockIn}
          onChange={(e) => setClockIn(e.target.value)}
          error={errors.clockIn}
        />
        <TextField
          label="Clock-out time"
          name="clock_out"
          type="time"
          disabled={noWork}
          value={noWork ? "" : clockOut}
          onChange={(e) => setClockOut(e.target.value)}
          hint={noWork ? undefined : "Leave empty if still working"}
        />
        {!noWork && (
          <div className="col-span-full -mt-2 flex flex-wrap gap-2 text-[13px]">
            <button type="button" className="text-brand hover:underline" onClick={() => setClockIn(now())}>
              Clock-in now
            </button>
            <span className="text-muted">·</span>
            <button type="button" className="text-brand hover:underline" onClick={() => setClockOut(now())}>
              Clock-out now
            </button>
          </div>
        )}
        <TextField
          label="Break duration (minutes)"
          name="break_minutes"
          type="number"
          inputMode="numeric"
          min={0}
          max={240}
          disabled={noWork}
          value={noWork ? "0" : breakMin}
          onChange={(e) => setBreakMin(e.target.value)}
          error={errors.breakMin}
        />
        <CalculatedField
          label="Total working hours"
          value={noWork ? "0h" : clockOut ? formatDuration(worked) : "—"}
          hint="(Clock-out − clock-in) − break"
        />
        <CalculatedField
          label="Overtime hours"
          value={noWork ? "0h" : formatDuration(overtime)}
          tone={overtime > 0 ? "success" : "brand"}
          hint="Time over 8h, at least 30 min, in 15-min blocks"
        />
        <TextAreaField label="Notes" name="notes" full value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
        {isEdit && (
          <TextField
            label="Reason for change"
            name="reason"
            required
            full
            placeholder="e.g. Forgot to clock out"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={errors.reason}
          />
        )}
      </form>
    </Drawer>
  );
}