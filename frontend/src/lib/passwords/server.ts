/**
 * Password Wallet helpers for server code only (server actions). Not a "use server" file,
 * so these can't be called from the browser — only from actions that already checked permissions.
 */
import { headers } from "next/headers";
import { mockUser } from "@/lib/mock/data";
import { mockAudit } from "@/lib/mock/users";
import { walletStore } from "@/lib/mock/passwords";
import { nextId, nowISO } from "@/lib/stock";
import { todayLocal } from "@/lib/utils/dates";
import { newWalletLoginErrors, type NewWalletLogin } from "@/lib/passwords";
import type { AuditAction, AuditChange } from "@/types/users";
import type { StoredWalletEntry, WalletCategory } from "@/types/passwords";

/** The signed-in user. Replace with the user from your auth session. */
export const walletActor = () => mockUser;

/** One audit log line for a wallet login. Never put a password in `changes` or `summary`. */
export async function logWallet(entry: StoredWalletEntry, action: AuditAction, changes: AuditChange[] = [], summary?: string) {
  // Django writes the audit log itself, inside the same transaction as the change.
  const h = await headers();
  mockAudit.push({
    id: nextId(
      "LOG",
      mockAudit.map((e) => e.id),
      5,
    ),
    at: nowISO(),
    userId: walletActor().id,
    userName: walletActor().fullName,
    businessId: entry.businessId,
    shopId: entry.shopId,
    module: "Passwords",
    action,
    recordId: entry.id,
    changes,
    summary,
    ip: h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "—",
  });
}

/** First problem with the logins added on the shop form (incl. the same name twice), or null. */
export function checkWalletLogins(logins: NewWalletLogin[]): string | null {
  const names = new Set<string>();
  for (const [i, l] of logins.entries()) {
    const problem = Object.values(newWalletLoginErrors(l))[0];
    if (problem) return `Password wallet, login ${i + 1}: ${problem}`;
    const key = l.name.trim().toLowerCase();
    if (names.has(key)) return `Password wallet: “${l.name.trim()}” is added twice.`;
    names.add(key);
  }
  return null;
}

/** Saves the logins to the Password Wallet for a new shop. Call only after checkWalletLogins() passed. */
export async function addWalletLogins(logins: NewWalletLogin[], shopId: string, businessId: string) {
  const clean = (v: string) => v.trim().replace(/\s+/g, " ") || undefined;
  for (const l of logins) {
    // Django: POST /api/passwords/ for each (encrypts the password)
    const entry: StoredWalletEntry = {
      id: nextId(
        "PWD",
        walletStore.map((e) => e.id),
        4,
      ),
      businessId,
      shopId,
      name: clean(l.name) ?? "",
      category: l.category as WalletCategory,
      url: l.url.trim() || undefined,
      username: clean(l.username),
      email: l.email.trim() || undefined,
      agentNumber: clean(l.agentNumber),
      siteNumber: clean(l.siteNumber),
      notes: l.notes.trim() || undefined,
      password: l.password,
      passwordChangedAt: todayLocal(),
      createdAt: nowISO(),
      createdBy: walletActor().fullName,
    };
    walletStore.push(entry);
    await logWallet(entry, "Create", [], `Login “${entry.name}” added with the new shop`);
  }
}
