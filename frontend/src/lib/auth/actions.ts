"use server";

/**
 * Sign-in related Server Actions.
 * Mock today; swap the bodies for Django API calls later.
 */

import { checkSetup, type SetupErrors, type SetupInput } from "@/lib/setup";
import { emailName } from "@/lib/setup";
import { normalisePhone } from "@/lib/users";

export type ResetRequestResult = { ok: true } | { ok: false; error: string };

export type SetupResult = { ok: true; email: string } | { ok: false; error: string; fieldErrors?: SetupErrors };

/**
 * First-run setup: creates the Super Admin and their first business / shop in one go.
 * Everything is checked again here; the browser checks are only for quick feedback.
 */
export async function createSuperAdmin(input: SetupInput): Promise<SetupResult> {
  const fieldErrors = checkSetup(input);
  if (Object.keys(fieldErrors).length) {
    return { ok: false, error: "Some details need fixing before the account can be created.", fieldErrors };
  }

  const owner = {
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: normalisePhone(input.phone)!,
    // The owner signs in with their email. The system still keeps a username, made from the email:
    // siva.k@shop.lk → "siva.k" (Django should add a number if it's already taken).
    username: emailName(input.email).replace(/[^a-z0-9._]/g, "").slice(0, 30) || "owner",
    twoFactor: input.twoFactor,
  };

  // TODO Django: POST /api/setup/ { owner (+ password), business } in ONE transaction.
  //   - MUST refuse (403) once any Super Admin exists, so this page can only ever be used once.
  //   - Django hashes the password; never store or log it here.
  //   - Create the business / shop (one record: name, address, phone, reg. no., currency, hours),
  //     then the User with the Super Admin role, scope "all".
  //   - Write the first audit log entry ("System set up").
  // The demo data already has a Super Admin, so in mock mode we accept and do nothing.
  void owner;

  return { ok: true, email: owner.email };
}

/**
 * Someone forgot their password: let the administrators know.
 * Accounts are created by an administrator, who resets the password from
 * Users & Roles → user → "Reset password" and hands over a temporary one in person.
 *
 * Always answers the same way whether or not the account exists, so this form
 * can't be used to find out which usernames are real.
 */
export async function requestPasswordReset(identifier: string): Promise<ResetRequestResult> {
  const value = identifier.trim();
  if (!value) return { ok: false, error: "Enter your username or email." };
  if (value.length > 150) return { ok: false, error: "That's too long for a username or email." };

  // TODO Django: POST /api/auth/password-reset-requests/ { identifier }
  //   - if the account exists and is active, create a request and notify users with "users.users.edit"
  //   - rate-limit by IP and identifier
  //   - never reveal whether the account exists
  return { ok: true };
}
