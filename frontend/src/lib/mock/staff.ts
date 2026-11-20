/**
 * Staff Management mock data. Kept separate from mock-data.ts.
 * The core employee list (name, share code, shop, hourly rate, shift) is `mockEmployees`
 * in mock-data.ts. This file adds the HR details for each of those employees.
 */
import type { Employee } from "@/lib/mock-data";

export type EmploymentType = "Full-time" | "Part-time" | "Temporary";
export type PayFrequency = "Monthly" | "Weekly" | "Daily" | "Hourly";

/** HR details for one employee (linked by employeeId). */
export interface StaffProfile {
  employeeId: string;
  /** NIC or passport number */
  nic: string;
  phone: string;
  email?: string;
  address: string;
  /** yyyy-mm-dd */
  dateOfBirth: string;
  joiningDate: string;
  leavingDate?: string;
  employmentType: EmploymentType;
  payFrequency: PayFrequency;
  /** Basic salary or wage rate, per payFrequency (LKR) */
  wageAmount: number;
  emergencyName: string;
  emergencyRelation?: string;
  emergencyPhone: string;
  photoUrl?: string;
  notes?: string;
  createdAt: string;
  createdBy: string;
}

export interface BranchAssignment {
  /** e.g. "BA-001" */
  id: string;
  employeeId: string;
  businessId: string;
  shopId: string;
  /** Role at this branch */
  role: string;
  startDate: string;
  /** Empty = still assigned */
  endDate?: string;
  /** The employee's home branch. Other assignments are extra (cover, shared staff). */
  isPrimary: boolean;
  assignedBy: string;
  notes?: string;
}

export type EmploymentEventType = "Joined" | "Promotion" | "Transfer" | "Pay change" | "Contract change" | "Status change" | "Left";

export interface EmploymentEvent {
  /** e.g. "EH-001" */
  id: string;
  employeeId: string;
  date: string;
  type: EmploymentEventType;
  details: string;
  from?: string;
  to?: string;
  recordedBy: string;
}

export type StaffDocumentType = "NIC copy" | "CV" | "Appointment letter" | "Certificate" | "Other";

export interface StaffDocument {
  id: string;
  employeeId: string;
  name: string;
  type: StaffDocumentType;
  sizeKb: number;
  uploadedAt: string;
  uploadedBy: string;
}

/** A former employee, so the list and history also show someone who has left. */
export const mockFormerEmployees: Employee[] = [
  { id: "EMP-011", name: "Chathura Bandara", shareCode: "SC-1011", role: "Cashier", businessId: "b2", shopId: "s4", hourlyRate: 430, shiftStart: "07:30", shiftEnd: "16:30", workDays: [1, 2, 3, 4, 5, 6], status: "Inactive" },
];

const base = { createdBy: "Siva K." };

export const mockStaffProfiles: StaffProfile[] = [
  { ...base, employeeId: "EMP-001", nic: "198512345678", phone: "077 111 2233", email: "nimal.p@supermart.lk", address: "12 Hill Street, Kandy", dateOfBirth: "1985-04-12", joiningDate: "2021-03-15", employmentType: "Full-time", payFrequency: "Monthly", wageAmount: 156000, emergencyName: "Shanthi Perera", emergencyRelation: "Wife", emergencyPhone: "071 222 3344", createdAt: "2021-03-10" },
  { ...base, employeeId: "EMP-002", nic: "927654321V", phone: "076 222 3344", address: "45/2 Temple Road, Katugastota", dateOfBirth: "1992-09-30", joiningDate: "2022-01-10", employmentType: "Full-time", payFrequency: "Hourly", wageAmount: 450, emergencyName: "Sunil Silva", emergencyRelation: "Father", emergencyPhone: "081 223 4455", notes: "Can cover Galle branch on weekends.", createdAt: "2022-01-05" },
  { ...base, employeeId: "EMP-003", nic: "199023456789", phone: "077 333 4455", email: "kasun.d@supermart.lk", address: "8 Church Street, Galle Fort", dateOfBirth: "1990-02-18", joiningDate: "2022-06-01", employmentType: "Full-time", payFrequency: "Monthly", wageAmount: 156000, emergencyName: "Malini Dias", emergencyRelation: "Mother", emergencyPhone: "091 222 1133", createdAt: "2022-05-25" },
  { ...base, employeeId: "EMP-004", nic: "200134567890", phone: "070 444 5566", address: "22 Beach Road, Unawatuna", dateOfBirth: "2001-07-04", joiningDate: "2024-11-01", employmentType: "Part-time", payFrequency: "Hourly", wageAmount: 450, emergencyName: "Roshan Fernando", emergencyRelation: "Brother", emergencyPhone: "077 999 1122", notes: "Studying in the mornings. Afternoon and evening shifts only.", createdAt: "2024-10-28" },
  { ...base, employeeId: "EMP-005", nic: "198845678901", phone: "071 555 6677", email: "anushka.r@freshgrocers.lk", address: "17 Park Avenue, Colombo 05", dateOfBirth: "1988-12-01", joiningDate: "2020-11-20", employmentType: "Full-time", payFrequency: "Monthly", wageAmount: 156000, emergencyName: "Dinesh Rajapaksha", emergencyRelation: "Husband", emergencyPhone: "077 444 3322", createdAt: "2020-11-15" },
  { ...base, employeeId: "EMP-006", nic: "953456789V", phone: "075 666 7788", address: "3 Mosque Lane, Dehiwala", dateOfBirth: "1995-03-22", joiningDate: "2023-02-15", employmentType: "Full-time", payFrequency: "Daily", wageAmount: 4000, emergencyName: "Fathima Rizwan", emergencyRelation: "Sister", emergencyPhone: "071 455 2211", createdAt: "2023-02-10" },
  { ...base, employeeId: "EMP-007", nic: "199156789012", phone: "071 777 8899", email: "tharindu.s@freshgrocers.lk", address: "90 High Level Road, Nugegoda", dateOfBirth: "1991-06-15", joiningDate: "2021-02-01", employmentType: "Full-time", payFrequency: "Monthly", wageAmount: 145600, emergencyName: "Nayana Silva", emergencyRelation: "Wife", emergencyPhone: "077 888 1100", createdAt: "2021-01-25" },
  { ...base, employeeId: "EMP-008", nic: "199367890123", phone: "076 888 9900", email: "sachini.m@homekitchen.lk", address: "5 Lake Road, Kurunegala", dateOfBirth: "1993-10-09", joiningDate: "2023-01-05", employmentType: "Full-time", payFrequency: "Monthly", wageAmount: 145600, emergencyName: "Ajith Mendis", emergencyRelation: "Father", emergencyPhone: "037 222 5566", createdAt: "2022-12-28" },
  { ...base, employeeId: "EMP-009", nic: "198978901234", phone: "075 999 0011", email: "dilan.s@mobilehub.lk", address: "28 Sea Street, Negombo", dateOfBirth: "1989-01-27", joiningDate: "2023-08-12", employmentType: "Full-time", payFrequency: "Monthly", wageAmount: 145600, emergencyName: "Priyanka Senanayake", emergencyRelation: "Wife", emergencyPhone: "076 123 4567", createdAt: "2023-08-05" },
  { ...base, employeeId: "EMP-010", nic: "200289012345", phone: "070 101 2020", address: "14 Lewis Place, Negombo", dateOfBirth: "2002-05-19", joiningDate: "2026-09-15", employmentType: "Temporary", payFrequency: "Weekly", wageAmount: 20160, emergencyName: "Kumari Kumara", emergencyRelation: "Mother", emergencyPhone: "031 222 3344", notes: "Temporary contract until the end of the Christmas season.", createdAt: "2026-09-10" },
  { ...base, employeeId: "EMP-011", nic: "199790123456", phone: "077 202 3030", address: "6 Station Road, Maharagama", dateOfBirth: "1997-08-08", joiningDate: "2024-02-01", leavingDate: "2026-08-31", employmentType: "Full-time", payFrequency: "Hourly", wageAmount: 430, emergencyName: "Anoma Bandara", emergencyRelation: "Mother", emergencyPhone: "011 285 6677", notes: "Resigned. Moved abroad.", createdAt: "2024-01-25" },
];

export const mockBranchAssignments: BranchAssignment[] = [
  { id: "BA-001", employeeId: "EMP-001", businessId: "b1", shopId: "s1", role: "Branch Manager", startDate: "2021-03-15", isPrimary: true, assignedBy: "Siva K." },
  { id: "BA-002", employeeId: "EMP-002", businessId: "b1", shopId: "s1", role: "Cashier", startDate: "2022-01-10", isPrimary: true, assignedBy: "Nimal Perera" },
  { id: "BA-003", employeeId: "EMP-002", businessId: "b1", shopId: "s2", role: "Relief cashier (weekends)", startDate: "2026-11-01", endDate: "2026-12-31", isPrimary: false, assignedBy: "Siva K.", notes: "Covering while Ishara is on leave." },
  { id: "BA-004", employeeId: "EMP-003", businessId: "b1", shopId: "s2", role: "Branch Manager", startDate: "2022-06-01", isPrimary: true, assignedBy: "Siva K." },
  { id: "BA-005", employeeId: "EMP-004", businessId: "b1", shopId: "s2", role: "Cashier", startDate: "2024-11-01", isPrimary: true, assignedBy: "Kasun Dias" },
  { id: "BA-006", employeeId: "EMP-005", businessId: "b2", shopId: "s3", role: "Branch Manager", startDate: "2020-11-20", isPrimary: true, assignedBy: "Siva K." },
  { id: "BA-007", employeeId: "EMP-006", businessId: "b2", shopId: "s3", role: "Stock Keeper", startDate: "2023-02-15", isPrimary: true, assignedBy: "Anushka Rajapaksha" },
  { id: "BA-008", employeeId: "EMP-006", businessId: "b2", shopId: "s4", role: "Stock Keeper (shared)", startDate: "2026-09-01", isPrimary: false, assignedBy: "Siva K.", notes: "Does the Nugegoda stock count every Friday." },
  { id: "BA-009", employeeId: "EMP-007", businessId: "b2", shopId: "s3", role: "Assistant Manager", startDate: "2021-02-01", endDate: "2024-06-30", isPrimary: true, assignedBy: "Siva K." },
  { id: "BA-010", employeeId: "EMP-007", businessId: "b2", shopId: "s4", role: "Branch Manager", startDate: "2024-07-01", isPrimary: true, assignedBy: "Siva K." },
  { id: "BA-011", employeeId: "EMP-008", businessId: "b3", shopId: "s5", role: "Branch Manager", startDate: "2023-01-05", isPrimary: true, assignedBy: "Siva K." },
  { id: "BA-012", employeeId: "EMP-009", businessId: "b4", shopId: "s6", role: "Branch Manager", startDate: "2023-08-12", isPrimary: true, assignedBy: "Siva K." },
  { id: "BA-013", employeeId: "EMP-010", businessId: "b4", shopId: "s6", role: "Sales Assistant", startDate: "2026-09-15", endDate: "2026-12-31", isPrimary: true, assignedBy: "Dilan Senanayake" },
  { id: "BA-014", employeeId: "EMP-011", businessId: "b2", shopId: "s4", role: "Cashier", startDate: "2024-02-01", endDate: "2026-08-31", isPrimary: true, assignedBy: "Tharindu Silva" },
];

export const mockEmploymentHistory: EmploymentEvent[] = [
  { id: "EH-001", employeeId: "EMP-005", date: "2020-11-20", type: "Joined", details: "Joined as Branch Manager, Colombo 05", recordedBy: "Siva K." },
  { id: "EH-002", employeeId: "EMP-007", date: "2021-02-01", type: "Joined", details: "Joined as Assistant Manager, Colombo 05", recordedBy: "Siva K." },
  { id: "EH-003", employeeId: "EMP-001", date: "2021-03-15", type: "Joined", details: "Joined as Branch Manager, Kandy Branch", recordedBy: "Siva K." },
  { id: "EH-004", employeeId: "EMP-002", date: "2022-01-10", type: "Joined", details: "Joined as Cashier, Kandy Branch", recordedBy: "Nimal Perera" },
  { id: "EH-005", employeeId: "EMP-003", date: "2022-06-01", type: "Joined", details: "Joined as Branch Manager, Galle Branch", recordedBy: "Siva K." },
  { id: "EH-006", employeeId: "EMP-008", date: "2023-01-05", type: "Joined", details: "Joined as Branch Manager, Kurunegala", recordedBy: "Siva K." },
  { id: "EH-007", employeeId: "EMP-006", date: "2023-02-15", type: "Joined", details: "Joined as Stock Keeper, Colombo 05", recordedBy: "Anushka Rajapaksha" },
  { id: "EH-008", employeeId: "EMP-009", date: "2023-08-12", type: "Joined", details: "Joined as Branch Manager, Negombo", recordedBy: "Siva K." },
  { id: "EH-009", employeeId: "EMP-011", date: "2024-02-01", type: "Joined", details: "Joined as Cashier, Nugegoda", recordedBy: "Tharindu Silva" },
  { id: "EH-010", employeeId: "EMP-007", date: "2024-07-01", type: "Transfer", details: "Moved to run the new Nugegoda branch", from: "Colombo 05", to: "Nugegoda", recordedBy: "Siva K." },
  { id: "EH-011", employeeId: "EMP-007", date: "2024-07-01", type: "Promotion", details: "Promoted to Branch Manager", from: "Assistant Manager", to: "Branch Manager", recordedBy: "Siva K." },
  { id: "EH-012", employeeId: "EMP-004", date: "2024-11-01", type: "Joined", details: "Joined as Temporary Cashier, Galle Branch", recordedBy: "Kasun Dias" },
  { id: "EH-013", employeeId: "EMP-004", date: "2025-03-01", type: "Contract change", details: "Made permanent (part-time)", from: "Temporary", to: "Part-time", recordedBy: "Siva K." },
  { id: "EH-014", employeeId: "EMP-001", date: "2026-01-01", type: "Pay change", details: "Annual increment", from: "LKR 140,400 / month", to: "LKR 156,000 / month", recordedBy: "Siva K." },
  { id: "EH-015", employeeId: "EMP-011", date: "2026-08-31", type: "Left", details: "Resigned. Moved abroad.", recordedBy: "Tharindu Silva" },
  { id: "EH-016", employeeId: "EMP-010", date: "2026-09-15", type: "Joined", details: "Joined as Temporary Sales Assistant, Negombo (Christmas season)", recordedBy: "Dilan Senanayake" },
  { id: "EH-017", employeeId: "EMP-006", date: "2026-09-01", type: "Transfer", details: "Also covers Nugegoda stock counts (shared)", to: "Colombo 05 + Nugegoda", recordedBy: "Siva K." },
];

export const mockStaffDocuments: StaffDocument[] = [
  { id: "SD-01", employeeId: "EMP-001", name: "NIC copy.pdf", type: "NIC copy", sizeKb: 310, uploadedAt: "2021-03-10", uploadedBy: "Siva K." },
  { id: "SD-02", employeeId: "EMP-001", name: "Appointment letter.pdf", type: "Appointment letter", sizeKb: 180, uploadedAt: "2021-03-15", uploadedBy: "Siva K." },
  { id: "SD-03", employeeId: "EMP-002", name: "NIC copy.jpg", type: "NIC copy", sizeKb: 920, uploadedAt: "2022-01-05", uploadedBy: "Nimal Perera" },
  { id: "SD-04", employeeId: "EMP-004", name: "CV – Ishara Fernando.pdf", type: "CV", sizeKb: 240, uploadedAt: "2024-10-28", uploadedBy: "Kasun Dias" },
  { id: "SD-05", employeeId: "EMP-007", name: "Promotion letter 2024.pdf", type: "Appointment letter", sizeKb: 150, uploadedAt: "2024-07-01", uploadedBy: "Siva K." },
  { id: "SD-06", employeeId: "EMP-010", name: "Temporary contract.pdf", type: "Appointment letter", sizeKb: 210, uploadedAt: "2026-09-10", uploadedBy: "Dilan Senanayake" },
];