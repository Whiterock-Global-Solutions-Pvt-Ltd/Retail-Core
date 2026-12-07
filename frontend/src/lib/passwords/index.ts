/**
 * Password Wallet rules and helpers (safe in the browser).
 * Reading data: @/lib/passwords/data (server). Saving / showing passwords: @/lib/passwords/actions.
 */
import type { WalletCategory, WalletEntry } from "@/types/passwords";

export type * from "@/types/passwords";

export const WALLET_CATEGORIES: WalletCategory[] = [
  "Delivery platform",
  "Supplier portal",
  "Bank / payments",
  "POS / till",
  "Wi-Fi / network",
  "CCTV / alarm",
  "Email / software",
  "Utilities",
  "Government / tax",
  "Other",
];

/** A password older than this shows "Change due". */
export const CHANGE_AFTER_DAYS = 180;
/** A shown password is hidden again after this long. */
export const REVEAL_SECONDS = 30;
export const MAX_PASSWORD_LENGTH = 200;

/** Whole days between two yyyy-mm-dd dates (b − a). */
function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Is the password due to be changed? An empty `today` (server render) says no. */
export function changeDue(entry: Pick<WalletEntry, "passwordChangedAt">, today: string): boolean {
  return !!today && daysBetween(entry.passwordChangedAt, today) >= CHANGE_AFTER_DAYS;
}

/**
 * Is the entry inside the top-bar scope? A business-wide entry (no shop) shows for every shop of
 * that business, so a shop manager still sees the company logins their shop uses.
 */
export function inWalletScope(
  entry: Pick<WalletEntry, "businessId" | "shopId">,
  scope: { businessId: string; shopId: string },
  shops: { id: string; businessId: string }[],
): boolean {
  if (scope.shopId !== "all") {
    if (entry.shopId) return entry.shopId === scope.shopId;
    return entry.businessId === shops.find((s) => s.id === scope.shopId)?.businessId;
  }
  return scope.businessId === "all" || entry.businessId === scope.businessId;
}

/** "https://merchants.ubereats.com/login" → "merchants.ubereats.com" */
export function siteName(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const isWebUrl = (url: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(url.trim());

// No look-alike characters (0/O, 1/l/I) so a password read out over the phone is typed correctly
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";
const SYMBOLS = "!@#$%&*?-_=+";

/** A random password with at least one lower, upper, digit and symbol. Uses the browser's secure random numbers. */
export function generatePassword(length = 16): string {
  const pick = (set: string, n: number) => {
    const out: string[] = [];
    const buf = new Uint32Array(n);
    crypto.getRandomValues(buf);
    for (const v of buf) out.push(set[v % set.length]);
    return out;
  };
  const all = LOWER + UPPER + DIGITS + SYMBOLS;
  const chars = [...pick(LOWER, 1), ...pick(UPPER, 1), ...pick(DIGITS, 1), ...pick(SYMBOLS, 1), ...pick(all, length - 4)];
  // Shuffle so the guaranteed characters aren't always first
  const order = new Uint32Array(chars.length);
  crypto.getRandomValues(order);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = order[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

/** Rough strength, shown under the password field. */
export function passwordStrength(pw: string): { label: "Weak" | "Fair" | "Strong"; tone: "danger" | "warning" | "success" } | null {
  if (!pw) return null;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  if (pw.length >= 12 && kinds >= 3) return { label: "Strong", tone: "success" };
  if (pw.length >= 8 && kinds >= 2) return { label: "Fair", tone: "warning" };
  return { label: "Weak", tone: "danger" };
}

// --- Logins added from the shop form -------------------------------------------

/**
 * A login typed into the Password wallet card on Add shop. Same fields as Password Wallet › Add login;
 * the shop is the one being created.
 */
export interface NewWalletLogin {
  name: string;
  category: WalletCategory | "";
  url: string;
  email: string;
  username: string;
  password: string;
  agentNumber: string;
  siteNumber: string;
  notes: string;
}

export const emptyWalletLogin = (): NewWalletLogin => ({
  name: "",
  category: "",
  url: "",
  email: "",
  username: "",
  password: "",
  agentNumber: "",
  siteNumber: "",
  notes: "",
});

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Problems with one new login, keyed by field (empty = fine). Same rules as the Add login drawer. */
export function newWalletLoginErrors(l: NewWalletLogin): Partial<Record<keyof NewWalletLogin, string>> {
  const errors: Partial<Record<keyof NewWalletLogin, string>> = {};
  if (!l.name.trim()) errors.name = "Enter a name for the login.";
  if (!(WALLET_CATEGORIES as string[]).includes(l.category)) errors.category = "Choose a category.";
  if (l.url.trim() && !isWebUrl(l.url)) errors.url = "Enter the full address, e.g. https://merchants.ubereats.com.";
  if (l.email.trim() && !isEmail(l.email)) errors.email = "Enter a valid email address.";
  if (!l.password) errors.password = "Enter the password.";
  else if (l.password.length > MAX_PASSWORD_LENGTH) errors.password = `Up to ${MAX_PASSWORD_LENGTH} characters.`;
  return errors;
}