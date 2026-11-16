/** Shared types used across RetailCore modules. */

export type RoleName =
  | "Super Admin"
  | "General Manager"
  | "Branch Manager"
  | "Accountant"
  | "Stock Manager"
  | "HR Manager"
  | "Employee";

/** Permission keys — keep in sync with the Django backend. The backend is the source of truth. */
export type Permission =
  | "view_dashboard"
  | "manage_shops"
  | "manage_sales"
  | "manage_stock"
  | "manage_expenses"
  | "view_reports"
  | "manage_staff"
  | "manage_attendance"
  | "manage_suppliers"
  | "manage_promotions"
  | "approve_expenses"
  | "approve_sales"
  | "approve_attendance"
  | "review_daily_reports"
  | "manage_users"
  | "manage_roles"
  | "view_audit_logs"
  | "manage_settings";

export interface CurrentUser {
  id: string;
  fullName: string;
  role: RoleName;
  /** "*" means every permission (Super Admin). */
  permissions: Permission[] | "*";
}

export interface Business {
  id: string;
  name: string;
}

export interface Shop {
  id: string;
  businessId: string;
  name: string;
}

/** Every status value used by badges across the system. */
export type Status =
  | "Active"
  | "Inactive"
  | "Suspended"
  | "Draft"
  | "Pending"
  | "Submitted"
  | "Approved"
  | "Reviewed"
  | "Rejected"
  | "Present"
  | "Late"
  | "Half-day"
  | "Absent"
  | "Holiday"
  | "In stock"
  | "Low stock"
  | "Reorder level"
  | "Out of stock"
  | "Upcoming"
  | "Expired"
  | "Paid"
  | "Partly paid"
  | "Overdue";

export type PaymentMethod = "cash" | "card" | "other";

export interface SalesRecord {
  id: string;
  /** ISO date, e.g. "2026-11-16" */
  date: string;
  biz: string;
  shop: string;
  cash: number;
  card: number;
  other: number;
  refund: number;
  txns: number;
  by: string;
  status: Status;
  notes?: string;
}

/** Payload sent from the Add daily sales form. */
export interface DailySalesInput {
  shopId: string;
  date: string;
  cash: number;
  card: number;
  other: number;
  refund: number;
  txns: number;
  notes: string;
  document?: File | null;
  /** true = Submit for approval, false = Save as draft */
  submit: boolean;
}