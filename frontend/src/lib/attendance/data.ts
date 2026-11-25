/**
 * Attendance reads for server pages. Mock data today; swap each body for a Django API call later.
 * The rules and calculations are in @/lib/attendance.
 */
import { mockAttendance, mockEmployees, mockHolidays, mockRota, mockSalaryAdvances, mockWageApprovals } from "@/lib/mock/data";
import { connection } from "next/server";
import { companyHolidayStore } from "@/lib/mock/company-holidays";
import type { CompanyHoliday } from "@/types/attendance";
import type { AttendanceRecord, Employee, HolidayRecord, RotaShift, SalaryAdvance, WageApprovalStatus } from "@/types/attendance";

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

// Django: GET /api/company-holidays/
export async function getCompanyHolidays(): Promise<CompanyHoliday[]> {
  await connection(); // read at request time (Cache Components)
  return [...companyHolidayStore].sort((a, b) => a.startDate.localeCompare(b.startDate));
}
