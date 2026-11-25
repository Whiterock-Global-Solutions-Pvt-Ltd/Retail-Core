"use server";

/**
 * Create / update / delete for users and roles, as Next.js Server Actions.
 * Every change is checked against the signed-in user's permissions and written to the audit log.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * Passwords are passed straight on to Django (which hashes them) — never stored or logged here.
 */
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import type { AppUser, AuditChange, AuditEntry, PermissionKey, RoleInput, UserAccess, UserInput } from "@/types/users";
import { mockAudit, mockRoles, mockUsers } from "@/lib/mock/users";
import { mockShops, mockUser } from "@/lib/mock/data";
import {
  ALL_PERMISSIONS,
  SUPER_ADMIN_ROLE_ID,
  can,
  checkRole,
  checkUser,
  deleteBlocker,
  normalisePhone,
  normaliseUsername,
  passwordProblems,
  permissionLabel,
  roleIdFromName,
} from "@/lib/users";
import { nextId, nowISO } from "@/lib/stock";
import { normalizePermissions } from "@/lib/access";

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });

function refresh() {
  revalidatePath("/users", "layout");
}

/** The signed-in user. Replace with the user from your auth session. */
const actor = () => mockUser;

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "—";
}

async function log(entry: Omit<AuditEntry, "id" | "at" | "userId" | "userName" | "ip">) {
  // Django writes the audit log itself, inside the same transaction as the change.
  mockAudit.push({
    id: nextId(
      "LOG",
      mockAudit.map((e) => e.id),
      5,
    ),
    at: nowISO(),
    userId: actor().id,
    userName: actor().fullName,
    ip: await clientIp(),
    ...entry,
  });
}

/** Business / shop for the audit log line, when the user is limited to one. */
function scopeOf(access: UserAccess): { businessId?: string; shopId?: string } {
  if (access.scope === "business") return { businessId: access.businessId };
  if (access.scope === "shops" && access.shopIds.length === 1) {
    const shop = mockShops.find((s) => s.id === access.shopIds[0]);
    return { businessId: shop?.businessId, shopId: shop?.id };
  }
  return {};
}

function cleanAccess(access: UserAccess): UserAccess {
  if (access.scope === "shops") return { scope: "shops", shopIds: Array.from(new Set(access.shopIds)).sort() };
  return access;
}

function firstError(input: UserInput, editing?: AppUser): string | null {
  const errors = checkUser(input, {
    users: mockUsers,
    roles: mockRoles,
    shops: mockShops,
    editing,
    actorId: actor().id,
  });
  return Object.values(errors)[0] ?? null;
}

const roleName = (id: string) => mockRoles.find((r) => r.id === id)?.name ?? id;

/* ---------------- Users ---------------- */

export async function createUser(input: UserInput): Promise<ActionResult> {
  // Django: POST /api/users/  (Django hashes the password)
  if (!can(actor(), "users.users.add")) return fail("You don't have permission to add users.");
  const error = firstError(input);
  if (error) return fail(error);

  const user: AppUser = {
    id: nextId(
      "USR",
      mockUsers.map((u) => u.id),
      3,
    ),
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: normalisePhone(input.phone)!,
    username: normaliseUsername(input.username),
    roleId: input.roleId,
    access: cleanAccess(input.access),
    status: input.status,
    mustChangePassword: true,
    createdAt: nowISO(),
  };
  mockUsers.push(user);
  await log({
    ...scopeOf(user.access),
    module: "Users",
    action: "Create",
    recordId: user.id,
    changes: [],
    summary: `User created: ${user.fullName} (${roleName(user.roleId)})`,
  });
  refresh();
  return { ok: true, id: user.id };
}

export async function updateUser(id: string, input: UserInput): Promise<ActionResult> {
  // Django: PUT /api/users/<id>/
  if (!can(actor(), "users.users.edit")) return fail("You don't have permission to edit users.");
  const user = mockUsers.find((u) => u.id === id);
  if (!user) return fail("This user no longer exists.");
  const error = firstError(input, user);
  if (error) return fail(error);

  const next = {
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: normalisePhone(input.phone)!,
    username: normaliseUsername(input.username),
    roleId: input.roleId,
    access: cleanAccess(input.access),
    status: input.status,
  };

  const changes: AuditChange[] = [];
  const diff = (field: string, from: string, to: string) => from !== to && changes.push({ field, from, to });
  diff("Name", user.fullName, next.fullName);
  diff("Email", user.email, next.email);
  diff("Phone", user.phone, next.phone);
  diff("Username", user.username, next.username);
  diff("Role", roleName(user.roleId), roleName(next.roleId));
  diff("Access", JSON.stringify(user.access), JSON.stringify(next.access));
  diff("Status", user.status, next.status);
  if (!changes.length) return { ok: true, id };

  Object.assign(user, next);
  await log({ ...scopeOf(user.access), module: "Users", action: "Update", recordId: id, changes });
  refresh();
  return { ok: true, id };
}

export async function deleteUser(id: string): Promise<ActionResult> {
  // Django: DELETE /api/users/<id>/
  if (!can(actor(), "users.users.delete")) return fail("You don't have permission to delete users.");
  const index = mockUsers.findIndex((u) => u.id === id);
  if (index < 0) return fail("This user no longer exists.");
  const user = mockUsers[index];
  const blocker = deleteBlocker(user, actor().id, mockUsers);
  if (blocker) return fail(blocker);

  mockUsers.splice(index, 1);
  await log({
    ...scopeOf(user.access),
    module: "Users",
    action: "Delete",
    recordId: id,
    changes: [],
    summary: `User deleted: ${user.fullName} (${user.username})`,
  });
  refresh();
  return { ok: true, id };
}

/** Sets a temporary password. The user must choose a new one at next login. */
export async function resetPassword(id: string, password: string, confirmPassword: string): Promise<ActionResult> {
  // Django: POST /api/users/<id>/reset-password/
  if (!can(actor(), "users.users.edit")) return fail("You don't have permission to reset passwords.");
  const user = mockUsers.find((u) => u.id === id);
  if (!user) return fail("This user no longer exists.");
  const problems = passwordProblems(password, user.username);
  if (problems.length) return fail(`Password needs: ${problems.join(", ").toLowerCase()}.`);
  if (password !== confirmPassword) return fail("The passwords don't match.");

  user.mustChangePassword = true;
  await log({
    ...scopeOf(user.access),
    module: "Users",
    action: "Update",
    recordId: id,
    changes: [],
    summary: "Password reset — must change at next login",
  });
  refresh();
  return { ok: true, id };
}

/* ---------------- Roles ---------------- */

/** Saves the permission matrix. `changes` has the new permission list for each role that changed. */
export async function saveRolePermissions(changes: Record<string, PermissionKey[]>): Promise<ActionResult> {
  // Django: PATCH /api/roles/  [{ id, permissions }]
  if (!can(actor(), "users.roles.edit")) return fail("You don't have permission to change roles.");
  const valid = new Set<string>(ALL_PERMISSIONS);

  for (const [roleId, permissions] of Object.entries(changes)) {
    if (roleId === SUPER_ADMIN_ROLE_ID) continue; // always has everything
    const role = mockRoles.find((r) => r.id === roleId);
    if (!role) return fail("One of the roles no longer exists. Reload the page.");
    if (permissions.some((p) => !valid.has(p))) return fail("Unknown permission. Reload the page.");
  }

  let count = 0;
  for (const [roleId, permissions] of Object.entries(changes)) {
    const role = mockRoles.find((r) => r.id === roleId);
    if (!role || role.id === SUPER_ADMIN_ROLE_ID) continue;
    const next = normalizePermissions(permissions); // also turns on View wherever Add / Edit / Delete / Approve is on
    const diff: AuditChange[] = ALL_PERMISSIONS.filter((p) => role.permissions.includes(p) !== next.includes(p)).map(
      (p) => ({
        field: permissionLabel(p),
        from: next.includes(p) ? "Off" : "On",
        to: next.includes(p) ? "On" : "Off",
      }),
    );
    if (!diff.length) continue;
    role.permissions = next;
    count += 1;
    await log({ module: "Roles", action: "Update", recordId: role.name, changes: diff });
  }
  refresh();
  return { ok: true, id: String(count) };
}

export async function createRole(input: RoleInput): Promise<ActionResult> {
  // Django: POST /api/roles/
  if (!can(actor(), "users.roles.add")) return fail("You don't have permission to add roles.");
  const error = checkRole(input, mockRoles);
  if (error) return fail(error);
  const id = roleIdFromName(input.name);
  if (mockRoles.some((r) => r.id === id)) return fail("A role with a very similar name already exists.");

  const permissions = normalizePermissions(input.permissions);
  mockRoles.push({ id, name: input.name.trim(), description: input.description.trim(), system: false, permissions });
  await log({
    module: "Roles",
    action: "Create",
    recordId: input.name.trim(),
    changes: [],
    summary: `Role created with ${permissions.length} permission${permissions.length === 1 ? "" : "s"}`,
  });
  refresh();
  return { ok: true, id };
}

export async function deleteRole(id: string): Promise<ActionResult> {
  // Django: DELETE /api/roles/<id>/
  if (!can(actor(), "users.roles.delete")) return fail("You don't have permission to delete roles.");
  const index = mockRoles.findIndex((r) => r.id === id);
  if (index < 0) return fail("This role no longer exists.");
  const role = mockRoles[index];
  if (role.system) return fail("Built-in roles can't be deleted.");
  const assigned = mockUsers.filter((u) => u.roleId === id).length;
  if (assigned)
    return fail(`${assigned} user${assigned === 1 ? " has" : "s have"} this role. Move them to another role first.`);

  mockRoles.splice(index, 1);
  await log({ module: "Roles", action: "Delete", recordId: role.name, changes: [], summary: "Role deleted" });
  refresh();
  return { ok: true, id };
}