/**
 * Staff attendance: data access, business rules and calculations.
 * Mock data lives in @/lib/mock-data. Swap the get…() functions for API calls later.
 * The Django API must apply the same rules; these are for showing results instantly.
 */
import {
  mockAttendance,
  mockEmployees,
  mockHolidays,
  mockRota,
  mockSalaryAdvances,
  mockWageApprovals,
  type ApprovalStatus,
  type AttendanceRecord,
  type AttendanceStatus,
  type AuditEntry,
  type Employee,
  type HolidayRecord,
  type HolidayType,
  type RotaShift,
  type SalaryAdvance,
  type ShiftStatus,
  type WageApprovalStatus,
} from "@/lib/mock-data";

export type {
  ApprovalStatus,
  AttendanceRecord,
  AttendanceStatus,
  AuditEntry,
  Employee,
  HolidayRecord,
  HolidayType,
  RotaShift,
  SalaryAdvance,
  ShiftStatus,
  WageApprovalStatus,
};

/* ------------------------------------------------------------------ */
/* Business rules (one place to change them)                           */
/* ------------------------------------------------------------------ */

export const ATTENDANCE_RULES = {
  /** Normal working time per day. Anything above this may be overtime. */
  normalMinutesPerDay: 8 * 60,
  /** Overtime pay = hourly rate × this */
  overtimeRateMultiplier: 1.5,
  /** Extra time shorter than this is not counted as overtime */
  minimumOvertimeMinutes: 30,
  /** Overtime is rounded down to blocks of this many minutes */
  overtimeRoundingMinutes: 15,
  /** Clocking in more than this many minutes after the shift start = Late */
  lateAfterMinutes: 10,
  /** Working less than this = Half-day */
  halfDayBelowMinutes: 5 * 60,
  /** Employee EPF contribution deducted from the basic wage */
  epfEmployeeRate: 0.08,
};

export const ATTENDANCE_STATUSES: AttendanceStatus[] = ["Present", "Late", "Half-day", "Absent", "Holiday"];
export const HOLIDAY_TYPES: HolidayType[] = ["Annual leave", "Sick leave", "Casual leave", "Public holiday", "Unpaid leave"];

/** Statuses where the employee did not work, so there are no clock times. */
export const NO_WORK_STATUSES: AttendanceStatus[] = ["Absent", "Holiday"];

/* ------------------------------------------------------------------ */
/* Data access                                                         */
/* ------------------------------------------------------------------ */

// TODO: GET /api/employees/
export async function getEmployees(): Promise<Employee[]> {
  return mockEmployees;
}
// TODO: GET /api/attendance/
export async function getAttendance(): Promise<AttendanceRecord[]> {
  return mockAttendance;
}
// TODO: GET /api/rota/
export async function getRota(): Promise<RotaShift[]> {
  return mockRota;
}
// TODO: GET /api/holidays/
export async function getHolidays(): Promise<HolidayRecord[]> {
  return mockHolidays;
}
// TODO: GET /api/wages/inputs/
export async function getWageInputs(): Promise<{
  approvals: Record<string, WageApprovalStatus>;
  advances: SalaryAdvance[];
}> {
  return { approvals: mockWageApprovals, advances: mockSalaryAdvances };
}

/* ------------------------------------------------------------------ */
/* Time calculations                                                   */
/* ------------------------------------------------------------------ */

/** "08:30" → 510 */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Minutes from clock-in to clock-out. Handles shifts that pass midnight. */
export function spanMinutes(clockIn: string, clockOut: string): number {
  const diff = toMinutes(clockOut) - toMinutes(clockIn);
  return diff >= 0 ? diff : diff + 24 * 60;
}

/** Total working time: (clock-out − clock-in) − break. 0 if not clocked out yet. */
export function workedMinutes(r: { clockIn?: string; clockOut?: string; breakMinutes: number }): number {
  if (!r.clockIn || !r.clockOut) return 0;
  return Math.max(0, spanMinutes(r.clockIn, r.clockOut) - r.breakMinutes);
}

/** Overtime by the rules: time above the normal day, at least the minimum, rounded down. */
export function overtimeMinutes(worked: number): number {
  const { normalMinutesPerDay, minimumOvertimeMinutes, overtimeRoundingMinutes } = ATTENDANCE_RULES;
  const extra = worked - normalMinutesPerDay;
  if (extra < minimumOvertimeMinutes) return 0;
  return Math.floor(extra / overtimeRoundingMinutes) * overtimeRoundingMinutes;
}

/** Working time paid at the normal rate (up to the normal day). */
export function normalMinutes(worked: number): number {
  return Math.min(worked, ATTENDANCE_RULES.normalMinutesPerDay);
}

/** 495 → "8h 15m", 480 → "8h", 0 → "0h" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** 495 → 8.25 */
export function toHours(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100;
}

/**
 * Status the system suggests from the clock times.
 * With no clock-in yet it suggests "Present" (Absent and Holiday must be picked on purpose).
 * Staff can still change it (e.g. to Half-day agreed in advance).
 */
export function suggestStatus(clockIn: string | undefined, worked: number, shiftStart?: string): AttendanceStatus {
  if (!clockIn) return "Present";
  if (worked > 0 && worked < ATTENDANCE_RULES.halfDayBelowMinutes) return "Half-day";
  if (shiftStart && toMinutes(clockIn) - toMinutes(shiftStart) > ATTENDANCE_RULES.lateAfterMinutes) return "Late";
  return "Present";
}

/** Hourly overtime rate for an employee. */
export function overtimeRate(e: Employee): number {
  return e.hourlyRate * ATTENDANCE_RULES.overtimeRateMultiplier;
}

/* ------------------------------------------------------------------ */
/* Overtime list (worked out from attendance, never typed in by hand)  */
/* ------------------------------------------------------------------ */

export interface OvertimeRow {
  /** "OT-0123" (same number as the attendance record it comes from) */
  id: string;
  attendanceId: string;
  employee: Employee;
  businessId: string;
  shopId: string;
  date: string;
  normalMinutes: number;
  overtimeMinutes: number;
  rate: number;
  amount: number;
  notes?: string;
  approval: ApprovalStatus;
}

export function buildOvertime(records: AttendanceRecord[], employees: Employee[]): OvertimeRow[] {
  const byId = new Map(employees.map((e) => [e.id, e]));
  const rows: OvertimeRow[] = [];
  for (const r of records) {
    const e = byId.get(r.employeeId);
    const worked = workedMinutes(r);
    const ot = overtimeMinutes(worked);
    if (!e || ot === 0) continue;
    rows.push({
      id: r.id.replace("ATT", "OT"),
      attendanceId: r.id,
      employee: e,
      businessId: r.businessId,
      shopId: r.shopId,
      date: r.date,
      normalMinutes: normalMinutes(worked),
      overtimeMinutes: ot,
      rate: overtimeRate(e),
      amount: (ot / 60) * overtimeRate(e),
      notes: r.notes,
      approval: r.approval,
    });
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

/* ------------------------------------------------------------------ */
/* Wage report                                                         */
/* ------------------------------------------------------------------ */

export interface WageRow {
  employee: Employee;
  period: string;
  daysWorked: number;
  normalMinutes: number;
  overtimeMinutes: number;
  basicWage: number;
  overtimeAmount: number;
  epf: number;
  advance: number;
  deductions: number;
  totalPayable: number;
  /** Records in this period still waiting for approval (not paid yet) */
  pendingRecords: number;
  approval: WageApprovalStatus;
}

/** Only APPROVED working hours are paid. */
export function buildWageRow(
  employee: Employee,
  period: string,
  records: AttendanceRecord[],
  approvals: Record<string, WageApprovalStatus>,
  advances: SalaryAdvance[],
): WageRow {
  const mine = records.filter((r) => r.employeeId === employee.id && r.date.startsWith(period));
  const approved = mine.filter((r) => r.approval === "Approved" && !["Absent", "Holiday"].includes(r.status));

  let normal = 0;
  let overtime = 0;
  for (const r of approved) {
    const worked = workedMinutes(r);
    normal += normalMinutes(worked);
    overtime += overtimeMinutes(worked);
  }

  const basicWage = (normal / 60) * employee.hourlyRate;
  const overtimeAmount = (overtime / 60) * overtimeRate(employee);
  const epf = basicWage * ATTENDANCE_RULES.epfEmployeeRate;
  const advance = advances.filter((a) => a.employeeId === employee.id && a.period === period).reduce((s, a) => s + a.amount, 0);
  const deductions = epf + advance;

  return {
    employee,
    period,
    daysWorked: approved.length,
    normalMinutes: normal,
    overtimeMinutes: overtime,
    basicWage,
    overtimeAmount,
    epf,
    advance,
    deductions,
    totalPayable: Math.max(0, basicWage + overtimeAmount - deductions),
    pendingRecords: mine.filter((r) => r.approval === "Pending").length,
    approval: approvals[`${employee.id}|${period}`] ?? "Draft",
  };
}

/* ------------------------------------------------------------------ */
/* Audit trail                                                         */
/* ------------------------------------------------------------------ */

/** Describe what changed between two versions of a record, e.g. "Clock-out 17:00 → 17:45; Break 60 → 45 min". */
export function describeChanges(before: AttendanceRecord, after: AttendanceRecord): string {
  const parts: string[] = [];
  const add = (label: string, a: unknown, b: unknown, unit = "") => {
    if ((a ?? "") !== (b ?? "")) parts.push(`${label} ${a || "—"} → ${b || "—"}${unit}`);
  };
  add("Date", before.date, after.date);
  add("Clock-in", before.clockIn, after.clockIn);
  add("Clock-out", before.clockOut, after.clockOut);
  add("Break", before.breakMinutes, after.breakMinutes, " min");
  add("Status", before.status, after.status);
  add("Notes", before.notes, after.notes);
  return parts.join("; ");
}

/** True if a record belongs to the business/shop picked in the top bar ("all" = everything). */
export function inScope(item: { businessId: string; shopId: string }, businessId: string, shopId: string): boolean {
  return (businessId === "all" || item.businessId === businessId) && (shopId === "all" || item.shopId === shopId);
}