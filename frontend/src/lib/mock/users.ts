/**
 * Sample users, roles and audit log so the Users & Roles screens run before the Django API is connected.
 * Role permissions match the permission matrix in the design. Replace with GET /api/users/, /api/roles/, /api/audit-logs/.
 *
 * No passwords are kept here — Django stores them hashed and they are never sent back.
 * Kept on globalThis so pages and server actions share ONE copy in memory
 * (Next.js can bundle this file twice). Changes reset when the server restarts.
 */
import type { AppUser, AuditEntry, Role } from "@/types/users";
import { ALL_PERMISSIONS, SUPER_ADMIN_ROLE_ID } from "@/lib/users";

const roles: Role[] = [
  {
    id: SUPER_ADMIN_ROLE_ID,
    name: "Super Admin",
    description: "Owner of the system. Always has every permission.",
    system: true,
    permissions: ALL_PERMISSIONS,
  },
  {
    id: "role-general-manager",
    name: "General Manager",
    description: "Runs all businesses day to day.",
    system: true,
    permissions: [
      "dashboard.view",
      "shops.manage",
      "sales.manage",
      "stock.manage",
      "expenses.manage",
      "reports.view",
      "staff.manage",
      "attendance.manage",
      "suppliers.manage",
      "promotions.manage",
      "expenses.approve",
      "sales.review",
      "attendance.approve",
      "dailyReports.review",
    ],
  },
  {
    id: "role-branch-manager",
    name: "Branch Manager",
    description: "Runs one shop: sales, stock, attendance and daily reports.",
    system: true,
    permissions: [
      "dashboard.view",
      "sales.manage",
      "stock.manage",
      "expenses.manage",
      "reports.view",
      "attendance.manage",
      "sales.review",
      "attendance.approve",
      "dailyReports.review",
    ],
  },
  {
    id: "role-accountant",
    name: "Accountant",
    description: "Expenses and financial reports.",
    system: true,
    permissions: ["dashboard.view", "expenses.manage", "reports.view", "expenses.approve"],
  },
  {
    id: "role-stock-manager",
    name: "Stock Manager",
    description: "Products, stock levels and suppliers.",
    system: true,
    permissions: ["dashboard.view", "stock.manage", "reports.view", "suppliers.manage"],
  },
  {
    id: "role-hr-manager",
    name: "HR Manager",
    description: "Staff records, attendance and rota.",
    system: true,
    permissions: ["dashboard.view", "reports.view", "staff.manage", "attendance.manage", "attendance.approve"],
  },
  {
    id: "role-employee",
    name: "Employee",
    description: "Shop staff. Signs in to clock in and see their own rota.",
    system: true,
    permissions: [],
  },
];

// prettier-ignore
const users: AppUser[] = [
  { id: "USR-001", fullName: "Siva K.", email: "siva@retailcore.lk", phone: "077 000 1111", username: "owner", roleId: SUPER_ADMIN_ROLE_ID, access: { scope: "all" }, status: "Active", lastLogin: "2026-11-16T13:40:00+05:30", mustChangePassword: false, createdAt: "2026-01-05T09:00:00+05:30" },
  { id: "USR-004", fullName: "Nimal Perera", email: "nimal@supermart.lk", phone: "077 123 4567", username: "nimal.p", roleId: "role-branch-manager", access: { scope: "shops", shopIds: ["SHP-KAN-001"] }, status: "Active", lastLogin: "2026-11-16T07:50:00+05:30", mustChangePassword: false, createdAt: "2026-01-12T10:15:00+05:30" },
  { id: "USR-005", fullName: "Kasun Dissanayake", email: "kasun@supermart.lk", phone: "071 334 2210", username: "kasun.d", roleId: "role-branch-manager", access: { scope: "shops", shopIds: ["SHP-GAL-002"] }, status: "Active", lastLogin: "2026-11-16T20:41:00+05:30", mustChangePassword: false, createdAt: "2026-01-12T10:20:00+05:30" },
  { id: "USR-006", fullName: "Anushka Rajapaksha", email: "anushka@freshgrocers.lk", phone: "077 908 6612", username: "anushka.r", roleId: "role-branch-manager", access: { scope: "shops", shopIds: ["SHP-COL-003"] }, status: "Active", lastLogin: "2026-11-16T20:52:00+05:30", mustChangePassword: false, createdAt: "2026-02-03T09:40:00+05:30" },
  { id: "USR-007", fullName: "Rashmi Fonseka", email: "rashmi@retailcore.lk", phone: "071 552 0099", username: "rashmi.f", roleId: "role-accountant", access: { scope: "all" }, status: "Active", lastLogin: "2026-11-15T18:12:00+05:30", mustChangePassword: false, createdAt: "2026-01-20T11:00:00+05:30" },
  { id: "USR-008", fullName: "Tharindu Silva", email: "tharindu@freshgrocers.lk", phone: "075 210 4483", username: "tharindu.s", roleId: "role-branch-manager", access: { scope: "shops", shopIds: ["SHP-NUG-004"] }, status: "Active", lastLogin: "2026-11-15T20:46:00+05:30", mustChangePassword: false, createdAt: "2026-02-03T09:45:00+05:30" },
  { id: "USR-009", fullName: "Saman Kumara", email: "saman@supermart.lk", phone: "077 880 1144", username: "saman.k", roleId: "role-stock-manager", access: { scope: "business", businessId: "b1" }, status: "Active", lastLogin: "2026-11-16T10:38:00+05:30", mustChangePassword: false, createdAt: "2026-02-10T08:30:00+05:30" },
  { id: "USR-011", fullName: "Malini Herath", email: "malini@retailcore.lk", phone: "076 410 7732", username: "malini.h", roleId: "role-hr-manager", access: { scope: "all" }, status: "Active", lastLogin: "2026-11-14T09:02:00+05:30", mustChangePassword: false, createdAt: "2026-03-01T09:00:00+05:30" },
  { id: "USR-012", fullName: "Sachini Madushani", email: "sachini@homekitchen.lk", phone: "070 655 1290", username: "sachini.m", roleId: "role-branch-manager", access: { scope: "shops", shopIds: ["SHP-KUR-005"] }, status: "Active", lastLogin: "2026-11-16T20:31:00+05:30", mustChangePassword: false, createdAt: "2026-03-14T10:00:00+05:30" },
  { id: "USR-013", fullName: "Dilan Senanayake", email: "dilan@mobilehub.lk", phone: "072 118 9034", username: "dilan.s", roleId: "role-branch-manager", access: { scope: "shops", shopIds: ["SHP-NEG-006"] }, status: "Active", lastLogin: "2026-11-16T21:01:00+05:30", mustChangePassword: false, createdAt: "2026-04-02T09:30:00+05:30" },
  { id: "USR-015", fullName: "Hiruni Gamage", email: "hiruni@freshgrocers.lk", phone: "071 902 3318", username: "hiruni.g", roleId: "role-employee", access: { scope: "shops", shopIds: ["SHP-NUG-004"] }, status: "Suspended", lastLogin: "2026-10-02T16:21:00+05:30", mustChangePassword: false, createdAt: "2026-05-18T09:00:00+05:30" },
  { id: "USR-016", fullName: "Ruwan Jayasinghe", email: "ruwan@supermart.lk", phone: "077 540 8812", username: "ruwan.j", roleId: "role-employee", access: { scope: "shops", shopIds: ["SHP-KAN-001"] }, status: "Inactive", mustChangePassword: true, createdAt: "2026-11-10T14:20:00+05:30" },
];

// prettier-ignore
const audit: AuditEntry[] = [
  { id: "LOG-58213", at: "2026-11-16T13:41:00+05:30", userId: "USR-001", userName: "Siva K.", module: "Users", action: "Login", changes: [], ip: "112.135.4.20" },
  { id: "LOG-58212", at: "2026-11-16T12:05:00+05:30", userId: "USR-001", userName: "Siva K.", businessId: "b2", shopId: "SHP-COL-003", module: "Sales", action: "Approve", recordId: "SR-COL-10481", changes: [{ field: "Status", from: "Pending", to: "Approved" }], ip: "112.135.4.20" },
  { id: "LOG-58211", at: "2026-11-16T10:42:00+05:30", userId: "USR-009", userName: "Saman Kumara", businessId: "b1", shopId: "SHP-KAN-001", module: "Stock", action: "Create", recordId: "ADJ-2291", changes: [{ field: "Qty", from: "18", to: "58" }], ip: "175.157.20.11" },
  { id: "LOG-58210", at: "2026-11-16T09:31:00+05:30", userId: "USR-004", userName: "Nimal Perera", businessId: "b1", shopId: "SHP-KAN-001", module: "Attendance", action: "Update", recordId: "ATT-77120", changes: [{ field: "Clock-in", from: "8:30", to: "8:21" }], ip: "175.157.20.14" },
  { id: "LOG-58209", at: "2026-11-15T18:40:00+05:30", userId: "USR-007", userName: "Rashmi Fonseka", businessId: "b2", shopId: "SHP-NUG-004", module: "Expenses", action: "Delete", recordId: "EXP-3299", changes: [], summary: "Record removed", ip: "43.250.241.8" },
  { id: "LOG-58208", at: "2026-11-15T17:02:00+05:30", userId: "USR-001", userName: "Siva K.", module: "Roles", action: "Update", recordId: "Branch Manager", changes: [{ field: "Approve Sales", from: "Off", to: "On" }], ip: "112.135.4.20" },
  { id: "LOG-58207", at: "2026-11-15T09:20:00+05:30", userId: "USR-001", userName: "Siva K.", businessId: "b1", shopId: "SHP-GAL-002", module: "Daily reports", action: "Approve", recordId: "DR-2031", changes: [{ field: "Status", from: "Submitted", to: "Reviewed" }], ip: "112.135.4.20" },
  { id: "LOG-58206", at: "2026-11-14T16:10:00+05:30", userId: "USR-001", userName: "Siva K.", businessId: "b1", module: "Promotions", action: "Create", recordId: "PRM-0007", changes: [], summary: "Promotion created as draft", ip: "112.135.4.20" },
  { id: "LOG-58205", at: "2026-11-14T09:02:00+05:30", userId: "USR-011", userName: "Malini Herath", module: "Users", action: "Login", changes: [], ip: "43.250.240.77" },
  { id: "LOG-58204", at: "2026-11-10T14:20:00+05:30", userId: "USR-001", userName: "Siva K.", businessId: "b1", shopId: "SHP-KAN-001", module: "Users", action: "Create", recordId: "USR-016", changes: [], summary: "User created: Ruwan Jayasinghe (Employee)", ip: "112.135.4.20" },
  { id: "LOG-58203", at: "2026-10-03T08:15:00+05:30", userId: "USR-001", userName: "Siva K.", businessId: "b2", shopId: "SHP-NUG-004", module: "Users", action: "Update", recordId: "USR-015", changes: [{ field: "Status", from: "Active", to: "Suspended" }], ip: "112.135.4.20" },
];

const store = globalThis as typeof globalThis & {
  __retailcoreMockRoles?: Role[];
  __retailcoreMockUsers?: AppUser[];
  __retailcoreMockAudit?: AuditEntry[];
};
export const mockRoles: Role[] = (store.__retailcoreMockRoles ??= roles);
export const mockUsers: AppUser[] = (store.__retailcoreMockUsers ??= users);
export const mockAudit: AuditEntry[] = (store.__retailcoreMockAudit ??= audit);