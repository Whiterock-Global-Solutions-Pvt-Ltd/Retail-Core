/**
 * Staff reads for server pages. Mock data today; swap each body for a Django API call later.
 * An employee = core record (mock/data.ts, also used by attendance) + HR profile (mock/staff.ts).
 */
import { mockEmployees } from "@/lib/mock/data";
import type { Employee } from "@/types/attendance";
import { mockBranchAssignments, mockEmploymentHistory, mockFormerEmployees, mockStaffDocuments, mockStaffProfiles } from "@/lib/mock/staff";
import type { BranchAssignment, EmploymentEvent, StaffDocument } from "@/types/staff";
import type { StaffMember } from "@/lib/staff";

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
