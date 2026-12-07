"use server";

/**
 * Password Wallet: add / edit / delete logins and show a password, as Next.js Server Actions.
 * Every call checks the signed-in user's permission and is written to the audit log —
 * including each time a password is shown or copied. Passwords are never written to the log.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 */
import { revalidatePath } from "next/cache";
import { mockBusinesses, mockShops } from "@/lib/mock/data";
import { walletStore } from "@/lib/mock/passwords";
import { can } from "@/lib/users";
import { nextId, nowISO } from "@/lib/stock";
import { todayLocal } from "@/lib/utils/dates";
import { MAX_PASSWORD_LENGTH, WALLET_CATEGORIES, isEmail, isWebUrl } from "@/lib/passwords";
import type { AuditChange } from "@/types/users";
import { logWallet, walletActor } from "@/lib/passwords/server";
import type { StoredWalletEntry, WalletCategory } from "@/types/passwords";

export type WalletActionResult = { ok: true; id: string } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

/** The signed-in user. Replace with the user from your auth session. */
const actor = walletActor;
const refresh = () => revalidatePath("/passwords");
const clean = (s: string | undefined) => s?.trim().replace(/\s+/g, " ") || undefined;

/** "Kandy City Store" or "All shops · Lanka Retail Group" */
const placeName = (businessId: string, shopId?: string) =>
  shopId
    ? (mockShops.find((s) => s.id === shopId)?.name ?? shopId)
    : `All shops · ${mockBusinesses.find((b) => b.id === businessId)?.name ?? businessId}`;

const log = logWallet;

export interface WalletInput {
  /** Set when editing */
  id?: string;
  businessId: string;
  /** "" = all the business's shops */
  shopId: string;
  name: string;
  category: WalletCategory;
  url: string;
  username: string;
  email: string;
  agentNumber: string;
  siteNumber: string;
  /** New password. When editing, "" keeps the current one. */
  password: string;
  notes: string;
}

export async function saveWalletEntry(input: WalletInput): Promise<WalletActionResult> {
  const editing = !!input.id;
  if (!can(actor(), editing ? "passwords.edit" : "passwords.add"))
    return fail(`You don't have permission to ${editing ? "edit" : "add"} logins.`);

  const shop = input.shopId ? mockShops.find((s) => s.id === input.shopId) : undefined;
  if (input.shopId && !shop) return fail("Choose a shop.");
  const businessId = shop?.businessId ?? input.businessId;
  if (!mockBusinesses.some((b) => b.id === businessId)) return fail("Choose the business or shop it's for.");

  const name = clean(input.name);
  if (!name) return fail("Enter a name for the login.");
  if (!WALLET_CATEGORIES.includes(input.category)) return fail("Choose a category.");
  const url = input.url.trim() || undefined;
  if (url && !isWebUrl(url)) return fail("Enter the website as a full address, e.g. https://merchants.ubereats.com.");
  // A password is kept exactly as typed — spaces may be part of it
  const password = input.password;
  const email = input.email.trim() || undefined;
  if (email && !isEmail(email)) return fail("Enter a valid email address.");
  if (!editing && !password) return fail("Enter the password.");
  if (password.length > MAX_PASSWORD_LENGTH) return fail(`The password can be up to ${MAX_PASSWORD_LENGTH} characters.`);

  const duplicate = walletStore.find(
    (e) =>
      e.id !== input.id &&
      e.businessId === businessId &&
      (e.shopId ?? "") === (shop?.id ?? "") &&
      e.name.toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) return fail(`There's already a login called “${name}” here (${duplicate.id}).`);

  const fields = {
    businessId,
    shopId: shop?.id,
    name,
    category: input.category,
    url,
    username: clean(input.username),
    email,
    agentNumber: clean(input.agentNumber),
    siteNumber: clean(input.siteNumber),
    notes: input.notes.trim() || undefined,
  };

  // Django: PATCH /api/passwords/{id}/  or  POST /api/passwords/
  if (editing) {
    const entry = walletStore.find((e) => e.id === input.id);
    if (!entry) return fail("This login no longer exists.");
    const changes: AuditChange[] = [];
    const show = (v: string | undefined) => v ?? "—";
    for (const key of ["name", "category", "url", "username", "email", "agentNumber", "siteNumber", "notes"] as const) {
      if ((entry[key] ?? undefined) !== fields[key]) changes.push({ field: key, from: show(entry[key]), to: show(fields[key]) });
    }
    if ((entry.shopId ?? "") !== (fields.shopId ?? "") || entry.businessId !== businessId)
      changes.push({ field: "shop", from: placeName(entry.businessId, entry.shopId), to: placeName(businessId, fields.shopId) });
    const newPassword = !!password && password !== entry.password;
    // Never the password itself
    if (newPassword) changes.push({ field: "password", from: "••••••", to: "changed" });

    Object.assign(entry, fields, { updatedAt: nowISO(), updatedBy: actor().fullName });
    if (newPassword) {
      entry.password = password;
      entry.passwordChangedAt = todayLocal();
    }
    if (changes.length) await log(entry, "Update", changes);
    refresh();
    return { ok: true, id: entry.id };
  }

  const entry: StoredWalletEntry = {
    id: nextId(
      "PWD",
      walletStore.map((e) => e.id),
      4,
    ),
    ...fields,
    password,
    passwordChangedAt: todayLocal(),
    createdAt: nowISO(),
    createdBy: actor().fullName,
  };
  walletStore.push(entry);
  await log(entry, "Create", [], `Login “${name}” added`);
  refresh();
  return { ok: true, id: entry.id };
}

export async function deleteWalletEntry(id: string): Promise<WalletActionResult> {
  if (!can(actor(), "passwords.delete")) return fail("You don't have permission to delete logins.");
  const index = walletStore.findIndex((e) => e.id === id);
  if (index < 0) return fail("This login no longer exists.");
  const [entry] = walletStore.splice(index, 1);
  // Django: DELETE /api/passwords/{id}/
  await log(entry, "Delete", [], `Login “${entry.name}” deleted`);
  refresh();
  return { ok: true, id };
}

/**
 * Show one password (the eye button) or copy it. Needs "Show & copy passwords" permission,
 * and every call is written to the audit log with who, when and from where.
 */
export async function revealWalletPassword(
  id: string,
  purpose: "show" | "copy",
): Promise<{ ok: true; password: string } | { ok: false; error: string }> {
  if (!can(actor(), "passwords.approve")) return fail("You don't have permission to see passwords.");
  const entry = walletStore.find((e) => e.id === id);
  if (!entry) return fail("This login no longer exists.");
  // Django: POST /api/passwords/{id}/reveal/ { purpose } — decrypts, logs, returns it over HTTPS only
  await log(entry, "View", [], purpose === "copy" ? "Password copied" : "Password shown");
  return { ok: true, password: entry.password };
}
