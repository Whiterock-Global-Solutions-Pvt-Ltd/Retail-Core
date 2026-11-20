/**
 * Staff Management: data access, rules and helpers.
 * An employee = core record (mockEmployees in mock-data.ts, also used by attendance)
 *             + HR profile (mock-staff.ts).
 */
import { mockEmployees, type Employee } from "@/lib/mock-data";
import {
  mockBranchAssignments,
  mockEmploymentHistory,
  mockFormerEmployees,
  mockStaffDocuments,
  mockStaffProfiles,
  type BranchAssignment,
  type EmploymentEvent,
  type EmploymentEventType,
  type EmploymentType,
  type PayFrequency,
  type StaffDocument,
  type StaffDocumentType,
  type StaffProfile,
} from "@/lib/mock-staff";
import { formatCurrency } from "@/lib/utils";

export type {
  BranchAssignment,
  EmploymentEvent,
  EmploymentEventType,
  EmploymentType,
  PayFrequency,
  StaffDocument,
  StaffDocumentType,
  StaffProfile,
};

/** One employee with everything HR needs. */
export type StaffMember = Employee & StaffProfile;

export const EMPLOYMENT_TYPES: EmploymentType[] = ["Full-time", "Part-time", "Temporary"];
export const PAY_FREQUENCIES: PayFrequency[] = ["Monthly", "Weekly", "Daily", "Hourly"];
export const JOB_POSITIONS = [
  "Branch Manager",
  "Assistant Manager",
  "Cashier",
  "Sales Assistant",
  "Stock Keeper",
  "Delivery Driver",
  "Cleaner",
  "Security Guard",
];
export const STAFF_DOCUMENT_TYPES: StaffDocumentType[] = ["NIC copy", "CV", "Appointment letter", "Certificate", "Other"];
/** Day numbers used in Employee.workDays (0 = Sunday) with labels, Monday first. */
export const WORK_DAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

export const STAFF_RULES = {
  /** Youngest age the system accepts. Check this against current labour law before going live. */
  minimumAge: 16,
  /** Hours used to turn a salary into an hourly rate (for attendance pay and overtime) */
  hoursPerDay: 8,
  hoursPerWeek: 48,
  hoursPerMonth: 208, // 26 working days × 8 hours
};

/* ------------------------------------------------------------------ */
/* Data access                                                         */
/* ------------------------------------------------------------------ */

const allEmployees = () => [...mockEmployees, ...mockFormerEmployees];

function join(e: Employee): StaffMember | null {
  const p = mockStaffProfiles.find((x) => x.employeeId === e.id);
  return p ? { ...e, ...p } : null;
}

// TODO: GET /api/staff/
export async function getStaff(): Promise<StaffMember[]> {
  return allEmployees()
    .map(join)
    .filter((s): s is StaffMember => s !== null);
}

// TODO: GET /api/staff/{id}/
export async function getStaffMember(id: string): Promise<StaffMember | null> {
  const e = allEmployees().find((x) => x.id === id);
  return e ? join(e) : null;
}

// TODO: GET /api/staff/branch-assignments/
export async function getBranchAssignments(): Promise<BranchAssignment[]> {
  return mockBranchAssignments;
}

// TODO: GET /api/staff/history/
export async function getEmploymentHistory(): Promise<EmploymentEvent[]> {
  return [...mockEmploymentHistory].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

// TODO: GET /api/staff/{id}/documents/
export async function getStaffDocuments(employeeId?: string): Promise<StaffDocument[]> {
  return employeeId ? mockStaffDocuments.filter((d) => d.employeeId === employeeId) : mockStaffDocuments;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Hourly rate used by attendance pay and overtime, worked out from the salary. */
export function hourlyRateFrom(amount: number, frequency: PayFrequency): number {
  const { hoursPerDay, hoursPerWeek, hoursPerMonth } = STAFF_RULES;
  const divide = { Hourly: 1, Daily: hoursPerDay, Weekly: hoursPerWeek, Monthly: hoursPerMonth }[frequency];
  return Math.round((amount / divide) * 100) / 100;
}

/** 156000, "Monthly" → "LKR 156,000.00 / month" */
export function wageLabel(amount: number, frequency: PayFrequency): string {
  const per = { Monthly: "month", Weekly: "week", Daily: "day", Hourly: "hour" }[frequency];
  return `${formatCurrency(amount)} / ${per}`;
}

/** Next free share code, e.g. "SC-1012". */
export function nextShareCode(staff: { shareCode: string }[]): string {
  const max = Math.max(1000, ...staff.map((s) => Number(s.shareCode.replace(/\D/g, "")) || 0));
  return `SC-${max + 1}`;
}

/** Full years between date of birth and a date. ("1990-02-18", "2026-11-17") → 36 */
export function ageOn(dateOfBirth: string, on: string): number {
  const [y1, m1, d1] = dateOfBirth.split("-").map(Number);
  const [y2, m2, d2] = on.split("-").map(Number);
  return y2 - y1 - (m2 < m1 || (m2 === m1 && d2 < d1) ? 1 : 0);
}

/**
 * Sri Lankan NIC (old: 9 digits + V/X, new: 12 digits) or a passport number (1–2 letters + 7 digits).
 */
export function isValidNicOrPassport(value: string): boolean {
  const v = value.trim().toUpperCase();
  return /^\d{9}[VX]$/.test(v) || /^\d{12}$/.test(v) || /^[A-Z]{1,2}\d{7}$/.test(v);
}

/** "198512345678" → "1985•••••678" so ID numbers aren't fully shown on screen by default. */
export function maskId(value: string): string {
  return value.length <= 7 ? value : `${value.slice(0, 4)}${"•".repeat(value.length - 7)}${value.slice(-3)}`;
}

/** "Nimal Perera" → "NP" */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

/** "2026-01-01"-style status of an assignment on a given day. */
export function assignmentStatus(a: BranchAssignment, today: string): "Active" | "Upcoming" | "Ended" {
  if (a.startDate > today) return "Upcoming";
  if (a.endDate && a.endDate < today) return "Ended";
  return "Active";
}

/** "Mon–Sat" style label for working days. */
export function workDaysLabel(days: number[]): string {
  const labels = WORK_DAYS.filter((d) => days.includes(d.value)).map((d) => d.label);
  if (labels.length === 7) return "Every day";
  if (labels.join() === "Mon,Tue,Wed,Thu,Fri,Sat") return "Mon–Sat";
  if (labels.join() === "Mon,Tue,Wed,Thu,Fri") return "Mon–Fri";
  return labels.join(", ");
}