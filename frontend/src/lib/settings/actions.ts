"use server";

/**
 * Saves system settings and the signed-in user's own profile, password and notification choices.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * Every change is written to the audit log. Passwords are never stored or logged here.
 */
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import type { AuditChange, AuditEntry } from "@/types/users";
import type { PasswordChangeInput, ProfileInput, SettingKey, SystemSettings, UserPreferences } from "@/types/settings";
import { mockPreferences, mockSettings } from "@/lib/mock/settings";
import { mockAudit, mockRoles, mockUsers } from "@/lib/mock/users";
import { mockShops, mockUser } from "@/lib/mock/data";
import { DEFAULT_PREFERENCES, SETTING_LABELS, checkSettings, cleanSettings, settingText } from "@/lib/settings";
import { can, checkUser, normalisePhone, passwordProblems } from "@/lib/users";
import { nextId, nowISO } from "@/lib/stock";

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });

/** The signed-in user. Replace with the user from your auth session. */
const actor = () => mockUser;

async function log(entry: Omit<AuditEntry, "id" | "at" | "userId" | "userName" | "ip">) {
  // Django writes the audit log itself, inside the same transaction as the change.
  const h = await headers();
  mockAudit.push({
    id: nextId(
      "LOG",
      mockAudit.map((e) => e.id),
      5,
    ),
    at: nowISO(),
    userId: actor().id,
    userName: actor().fullName,
    ip: h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "—",
    ...entry,
  });
}

/* ---------------- System settings ---------------- */

export async function saveSettings(input: SystemSettings): Promise<ActionResult> {
  // Django: PUT /api/settings/
  if (!can(actor(), "settings.manage")) return fail("You don't have permission to change system settings.");
  const next = cleanSettings(input);
  const errors = checkSettings(next);
  const first = Object.values(errors)[0];
  if (first) return fail(first);

  const changes: AuditChange[] = (Object.keys(SETTING_LABELS) as SettingKey[])
    .filter((key) => mockSettings[key] !== next[key])
    .map((key) => ({
      field: SETTING_LABELS[key],
      from: settingText(key, mockSettings[key]),
      to: settingText(key, next[key]),
    }));
  if (!changes.length) return { ok: true, id: "0" };

  Object.assign(mockSettings, next);
  await log({ module: "Settings", action: "Update", recordId: "System settings", changes });
  // Some settings (e.g. Alert sound) are used by the app shell on every page.
  revalidatePath("/", "layout");
  return { ok: true, id: String(changes.length) };
}

/* ---------------- My profile ---------------- */

function me() {
  return mockUsers.find((u) => u.id === actor().id);
}

export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  // Django: PATCH /api/me/   (name, email and phone only — role and access can't be changed here)
  const user = me();
  if (!user) return fail("Your account wasn't found. Sign in again.");

  const errors = checkUser(
    { ...user, ...input },
    { users: mockUsers, roles: mockRoles, shops: mockShops, editing: user, actorId: user.id },
  );
  const first = errors.fullName ?? errors.email ?? errors.phone;
  if (first) return fail(first);

  const next = {
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: normalisePhone(input.phone)!,
  };
  const changes: AuditChange[] = [];
  if (next.fullName !== user.fullName) changes.push({ field: "Name", from: user.fullName, to: next.fullName });
  if (next.email !== user.email) changes.push({ field: "Email", from: user.email, to: next.email });
  if (next.phone !== user.phone) changes.push({ field: "Phone", from: user.phone, to: next.phone });
  if (!changes.length) return { ok: true, id: user.id };

  Object.assign(user, next);
  await log({ module: "Users", action: "Update", recordId: user.id, changes, summary: "Updated own profile" });
  revalidatePath("/profile");
  revalidatePath("/users", "layout");
  return { ok: true, id: user.id };
}

export async function changePassword(input: PasswordChangeInput): Promise<ActionResult> {
  // Django: POST /api/me/change-password/  — Django checks the current password against the stored hash.
  const user = me();
  if (!user) return fail("Your account wasn't found. Sign in again.");
  if (!input.currentPassword) return fail("Enter your current password.");

  // The minimum length comes from Settings, so drop the built-in length rule and add the configured one.
  const problems = passwordProblems(input.newPassword, user.username).filter((p) => !p.startsWith("At least"));
  if (input.newPassword.length < mockSettings.minPasswordLength)
    problems.unshift(`At least ${mockSettings.minPasswordLength} characters`);
  if (problems.length) return fail(`New password needs: ${problems.join(", ").toLowerCase()}.`);
  if (input.newPassword === input.currentPassword) return fail("Choose a password different from your current one.");
  if (input.newPassword !== input.confirmPassword) return fail("The new passwords don't match.");

  user.mustChangePassword = false;
  await log({ module: "Users", action: "Update", recordId: user.id, changes: [], summary: "Changed own password" });
  revalidatePath("/profile");
  return { ok: true, id: user.id };
}

export async function savePreferences(prefs: UserPreferences): Promise<ActionResult> {
  // Django: PUT /api/me/preferences/
  const user = me();
  if (!user) return fail("Your account wasn't found. Sign in again.");
  const clean = Object.fromEntries(
    (Object.keys(DEFAULT_PREFERENCES) as (keyof UserPreferences)[]).map((k) => [k, Boolean(prefs[k])]),
  ) as unknown as UserPreferences;
  mockPreferences[user.id] = clean;
  revalidatePath("/profile");
  return { ok: true, id: user.id };
}