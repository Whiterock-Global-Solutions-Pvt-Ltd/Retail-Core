/** Staff attendance, rota, holiday and wage types. Employee is shared with Staff Management. */

export interface Employee {
  /** e.g. "EMP-001" */
  id: string;
  name: string;
  /** Unique code used to clock in/out (the "employee share code") */
  shareCode: string;
  role: string;
  businessId: string;
  shopId: string;
  /** Hourly wage in LKR */
  hourlyRate: number;
  /** Usual shift, 24h "HH:mm" */
  shiftStart: string;
  shiftEnd: string;
  /** Working days, 0 = Sunday … 6 = Saturday */
  workDays: number[];
  status: "Active" | "Inactive";
}

export type AttendanceStatus = "Present" | "Late" | "Half-day" | "Absent" | "Holiday";

export type ApprovalStatus = "Pending" | "Approved" | "Rejected";

/** One line in a record's change history (audit trail). */
export interface AuditEntry {
  /** ISO date-time */
  at: string;
  by: string;
  change: string;
}

export interface AttendanceRecord {
  /** e.g. "ATT-0001" */
  id: string;
  employeeId: string;
  businessId: string;
  shopId: string;
  /** yyyy-mm-dd */
  date: string;
  clockIn?: string;
  clockOut?: string;
  breakMinutes: number;
  status: AttendanceStatus;
  /** Working hours approval by a manager */
  approval: ApprovalStatus;
  notes?: string;
  submittedBy: string;
  history: AuditEntry[];
}

export type ShiftStatus = "Scheduled" | "Completed" | "Missed" | "Cancelled";

export interface RotaShift {
  /** e.g. "ROT-0001" */
  id: string;
  employeeId: string;
  businessId: string;
  shopId: string;
  /** Monday of the week */
  weekStart: string;
  date: string;
  start: string;
  end: string;
  breakMinutes: number;
  status: ShiftStatus;
  assignedBy: string;
}

export type HolidayType = "Annual leave" | "Sick leave" | "Casual leave" | "Public holiday" | "Unpaid leave";

export interface HolidayRecord {
  /** e.g. "HOL-001" */
  id: string;
  employeeId: string;
  businessId: string;
  shopId: string;
  type: HolidayType;
  startDate: string;
  endDate: string;
  reason: string;
  notes?: string;
  status: ApprovalStatus;
}

export type WageApprovalStatus = "Draft" | "Pending" | "Approved";

export interface SalaryAdvance {
  employeeId: string;
  /** yyyy-mm */
  period: string;
  amount: number;
}

export type CompanyHolidayKind = "Public holiday" | "Shop closure";

/** A day (or days) off for a whole company or some shops: public holidays, stock-take closures… */
export interface CompanyHoliday {
  /** e.g. "CH-0003" */
  id: string;
  name: string;
  kind: CompanyHolidayKind;
  /** yyyy-mm-dd, inclusive */
  startDate: string;
  endDate: string;
  /** true = every shop; otherwise only `shopIds` */
  allShops: boolean;
  shopIds: string[];
  /** Staff are paid for the day */
  paid: boolean;
  notes?: string;
  createdBy: string;
  /** ISO date-time */
  createdAt: string;
}
