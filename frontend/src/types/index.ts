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
