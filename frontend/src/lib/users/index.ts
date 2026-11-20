/**
 * Shared rules for Users & Roles. Used by the forms (live feedback) and the server actions
 * (the final check), so both always agree. Django must enforce the same rules on its side.
 */
import type { CurrentUser } from "@/types";
import type {
  AppUser,
  AuditAction,
  AuditModule,
  PermissionKey,
  Role,
  UserAccess,
  UserInput,
  UserStatus,
} from "@/types/users";
type Lookup = {
  businessName: (businessId: string) => string;
  shopLabel: (shopId: string) => string;
};

export const SUPER_ADMIN_ROLE_ID = "role-super-admin";
export const USER_PAGE_SIZE = 10;
export const AUDIT_PAGE_SIZE = 15;
export const MIN_PASSWORD_LENGTH = 8;

/** In the same order as the permission matrix in the design. */
export const PERMISSIONS: {
  key: PermissionKey;
  label: string;
  group: "View & manage" | "Approve" | "Administration";
}[] = [
  { key: "dashboard.view", label: "View Dashboard", group: "View & manage" },
  { key: "shops.manage", label: "Manage Businesses / Shops", group: "View & manage" },
  { key: "sales.manage", label: "Manage Sales", group: "View & manage" },
  { key: "stock.manage", label: "Manage Stock", group: "View & manage" },
  { key: "expenses.manage", label: "Manage Expenses", group: "View & manage" },
  { key: "reports.view", label: "View Reports", group: "View & manage" },
  { key: "staff.manage", label: "Manage Staff", group: "View & manage" },
  { key: "attendance.manage", label: "Manage Attendance", group: "View & manage" },
  { key: "suppliers.manage", label: "Manage Suppliers", group: "View & manage" },
  { key: "promotions.manage", label: "Manage Promotions", group: "View & manage" },
  { key: "expenses.approve", label: "Approve Expenses", group: "Approve" },
  { key: "sales.review", label: "Review Sales", group: "Approve" },
  { key: "attendance.approve", label: "Approve Attendance", group: "Approve" },
  { key: "dailyReports.review", label: "Review Daily Reports", group: "Approve" },
  { key: "users.manage", label: "Manage Users", group: "Administration" },
  { key: "roles.manage", label: "Manage Roles", group: "Administration" },
  { key: "audit.view", label: "View Audit Logs", group: "Administration" },
  { key: "settings.manage", label: "Manage System Settings", group: "Administration" },
];

export const ALL_PERMISSIONS = PERMISSIONS.map((p) => p.key);

export const permissionLabel = (key: PermissionKey) => PERMISSIONS.find((p) => p.key === key)?.label ?? key;

export const USER_STATUSES: UserStatus[] = ["Active", "Inactive", "Suspended"];

export const AUDIT_MODULES: AuditModule[] = [
  "Users",
  "Roles",
  "Settings",
  "Sales",
  "Stock",
  "Expenses",
  "Attendance",
  "Daily reports",
  "Promotions",
];
export const AUDIT_ACTIONS: AuditAction[] = ["Login", "Create", "Update", "Delete", "Approve", "Reject", "Void", "Review", "Note"];

/** Does the signed-in user have this permission? "*" means everything (Super Admin). */
export function can(user: CurrentUser, permission: PermissionKey): boolean {
  return user.permissions === "*" || user.permissions.includes(permission as (typeof user.permissions)[number]);
}

export const rolePermissions = (role: Role | undefined): PermissionKey[] =>
  !role ? [] : role.id === SUPER_ADMIN_ROLE_ID ? ALL_PERMISSIONS : role.permissions;

export function accessLabel(access: UserAccess, lookup: Lookup): string {
  switch (access.scope) {
    case "all":
      return "All businesses";
    case "business":
      return `${lookup.businessName(access.businessId)} (all shops)`;
    case "shops":
      return access.shopIds.length === 1 ? lookup.shopLabel(access.shopIds[0]) : `${access.shopIds.length} shops`;
  }
}

/** Every shop label the user can reach, for the profile page. */
export function accessShopLabels(access: UserAccess, shops: { id: string; businessId: string }[], lookup: Lookup) {
  const list =
    access.scope === "all"
      ? shops
      : access.scope === "business"
        ? shops.filter((s) => s.businessId === access.businessId)
        : shops.filter((s) => access.shopIds.includes(s.id));
  return list.map((s) => lookup.shopLabel(s.id));
}

/** "077 123 4567" — accepts 0771234567, +94771234567, 94 77 123 4567 … */
export function normalisePhone(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) digits = `0${digits.slice(2)}`;
  if (!/^0\d{9}$/.test(digits)) return null;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export const normaliseUsername = (raw: string) => raw.trim().toLowerCase();

export type UserField = keyof Omit<UserInput, "access"> | "access";
export type UserErrors = Partial<Record<UserField, string>>;

/** Problems that matter for the password. Each must be fixed before saving. */
export function passwordProblems(password: string, username: string): string[] {
  const problems: string[] = [];
  if (password.length < MIN_PASSWORD_LENGTH) problems.push(`At least ${MIN_PASSWORD_LENGTH} characters`);
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) problems.push("Both letters and numbers");
  if (username && password.toLowerCase().includes(normaliseUsername(username)))
    problems.push("Not containing the username");
  return problems;
}

/**
 * Checks a user before saving. Returns one message per field.
 * `actorId` is the signed-in user — they can't lock themselves out.
 */
export function checkUser(
  input: UserInput,
  ctx: {
    users: AppUser[];
    roles: Role[];
    shops: { id: string; businessId: string }[];
    editing?: AppUser;
    actorId: string;
  },
): UserErrors {
  const e: UserErrors = {};
  const others = ctx.users.filter((u) => u.id !== ctx.editing?.id);

  if (input.fullName.trim().length < 2) e.fullName = "Enter the user's full name.";

  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address.";
  else if (others.some((u) => u.email.toLowerCase() === email)) e.email = "Another user already has this email.";

  if (!normalisePhone(input.phone)) e.phone = "Enter a 10-digit phone number, e.g. 077 123 4567.";

  const username = normaliseUsername(input.username);
  if (!/^[a-z0-9._]{3,30}$/.test(username))
    e.username = "3–30 characters: lowercase letters, numbers, dots and underscores.";
  else if (others.some((u) => u.username === username)) e.username = "This username is taken.";

  const role = ctx.roles.find((r) => r.id === input.roleId);
  if (!role) e.roleId = "Choose a role.";

  const access = input.access;
  const shopIds = new Set(ctx.shops.map((s) => s.id));
  if (access.scope === "business" && !ctx.shops.some((s) => s.businessId === access.businessId))
    e.access = "Choose a business.";
  if (access.scope === "shops") {
    if (access.shopIds.length === 0) e.access = "Choose at least one shop.";
    else if (access.shopIds.some((id) => !shopIds.has(id))) e.access = "One of the chosen shops doesn't exist.";
  }
  if (role?.id === SUPER_ADMIN_ROLE_ID && input.access.scope !== "all")
    e.access = "A Super Admin always has access to all businesses.";

  if (!USER_STATUSES.includes(input.status)) e.status = "Choose a status.";

  // Creating: a first password is required.
  if (!ctx.editing) {
    const problems = passwordProblems(input.password ?? "", input.username);
    if (problems.length) e.password = `Password needs: ${problems.join(", ").toLowerCase()}.`;
    else if (input.password !== input.confirmPassword) e.confirmPassword = "The passwords don't match.";
  }

  // Editing yourself: you can't lock yourself out.
  if (ctx.editing && ctx.editing.id === ctx.actorId) {
    if (input.status !== "Active") e.status = "You can't deactivate or suspend your own account.";
    if (input.roleId !== ctx.editing.roleId) e.roleId = "You can't change your own role. Ask another Super Admin.";
  }

  // There must always be at least one active Super Admin.
  if (ctx.editing && isLastActiveSuperAdmin(ctx.editing, ctx.users)) {
    if (input.roleId !== SUPER_ADMIN_ROLE_ID)
      e.roleId = "This is the only active Super Admin, so the role can't change.";
    if (input.status !== "Active") e.status = "This is the only active Super Admin, so they must stay active.";
  }
  return e;
}

export const isLastActiveSuperAdmin = (user: AppUser, users: AppUser[]) =>
  user.roleId === SUPER_ADMIN_ROLE_ID &&
  user.status === "Active" &&
  !users.some((u) => u.id !== user.id && u.roleId === SUPER_ADMIN_ROLE_ID && u.status === "Active");

/**
 * Users who have logged in are kept for the audit trail — set them to Inactive instead.
 * Only accounts that were never used can be deleted.
 */
export function deleteBlocker(user: AppUser, actorId: string, users: AppUser[]): string | null {
  if (user.id === actorId) return "You can't delete your own account.";
  if (isLastActiveSuperAdmin(user, users)) return "You can't delete the only active Super Admin.";
  if (user.lastLogin) return "This user has logged in before. Set them to Inactive instead, so their history is kept.";
  return null;
}

export function checkRole(input: { name: string }, roles: Role[], editingId?: string): string | null {
  const name = input.name.trim();
  if (name.length < 3) return "Give the role a name of at least 3 characters.";
  if (name.length > 40) return "Keep the role name under 40 characters.";
  if (roles.some((r) => r.id !== editingId && r.name.toLowerCase() === name.toLowerCase()))
    return "A role with this name already exists.";
  return null;
}

export const roleIdFromName = (name: string) =>
  `role-${name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;