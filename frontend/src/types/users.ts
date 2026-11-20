export type PermissionKey =
  | "dashboard.view"
  | "shops.manage"
  | "sales.manage"
  | "stock.manage"
  | "expenses.manage"
  | "reports.view"
  | "staff.manage"
  | "attendance.manage"
  | "suppliers.manage"
  | "promotions.manage"
  | "expenses.approve"
  | "sales.review"
  | "attendance.approve"
  | "dailyReports.review"
  | "users.manage"
  | "roles.manage"
  | "audit.view"
  | "settings.manage";

export interface Role {
  id: string;
  name: string;
  description: string;
  /** Built-in roles can't be renamed or deleted. Super Admin also always has every permission. */
  system: boolean;
  permissions: PermissionKey[];
}

export type UserStatus = "Active" | "Inactive" | "Suspended";

/** Which businesses and shops a user can see and work in. */
export type UserAccess =
  { scope: "all" } | { scope: "business"; businessId: string } | { scope: "shops"; shopIds: string[] };

export interface AppUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  username: string;
  roleId: string;
  access: UserAccess;
  status: UserStatus;
  /** ISO date-time; missing = never logged in */
  lastLogin?: string;
  /** The user must set a new password at next login (after create or a reset) */
  mustChangePassword: boolean;
  createdAt: string;
}

/** What the user form sends. Passwords are only sent, never stored or shown. */
export interface UserInput {
  fullName: string;
  email: string;
  phone: string;
  username: string;
  roleId: string;
  access: UserAccess;
  status: UserStatus;
  /** Only when creating a user */
  password?: string;
  confirmPassword?: string;
}

export interface RoleInput {
  name: string;
  description: string;
  permissions: PermissionKey[];
}

export type AuditModule =
  "Users" | "Roles" |"Settings" | "Sales" | "Stock" | "Expenses" | "Attendance" | "Daily reports" | "Promotions";

export type AuditAction = "Login" | "Create" | "Update" | "Delete" | "Approve" | "Reject" | "Void" | "Review" | "Note";

export interface AuditChange {
  field: string;
  from: string;
  to: string;
}

/** One line in the audit log. Read-only: never edited or deleted. */
export interface AuditEntry {
  id: string;
  /** ISO date-time */
  at: string;
  userId: string;
  userName: string;
  businessId?: string;
  shopId?: string;
  module: AuditModule;
  action: AuditAction;
  recordId?: string;
  changes: AuditChange[];
  /** Plain description when there are no field changes, e.g. "Record removed" */
  summary?: string;
  ip: string;
}