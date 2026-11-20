/** Staff Management (HR) types. An employee = Employee (attendance) + StaffProfile. */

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
