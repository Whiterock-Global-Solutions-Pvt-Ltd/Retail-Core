/** Password Wallet: shared logins the business uses (delivery portals, supplier sites, Wi-Fi, CCTV…). */

export type WalletCategory =
  | "Delivery platform"
  | "Supplier portal"
  | "Bank / payments"
  | "POS / till"
  | "Wi-Fi / network"
  | "CCTV / alarm"
  | "Email / software"
  | "Utilities"
  | "Government / tax"
  | "Other";

/**
 * One saved login, WITHOUT its password. This is all the browser ever gets in the list;
 * the password itself is fetched one at a time by revealWalletPassword (permission-checked, audit-logged).
 */
export interface WalletEntry {
  /** e.g. "PWD-0004" */
  id: string;
  businessId: string;
  /** Empty = used by all the business's shops (e.g. the company bank login) */
  shopId?: string;
  /** e.g. "Uber Eats Manager" */
  name: string;
  category: WalletCategory;
  /** Login page or app, e.g. "https://merchants.ubereats.com" */
  url?: string;
  /** Username, email or account number used to sign in */
  username?: string;
  /** Email address on the account (may differ from the username) */
  email?: string;
  /** Agent / merchant number the provider gave the business, e.g. for PayPoint or a delivery app */
  agentNumber?: string;
  /** Site / store number of this shop with the provider */
  siteNumber?: string;
  notes?: string;
  /** yyyy-mm-dd the password was last set, for "Change due" reminders */
  passwordChangedAt: string;
  /** ISO date-time */
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

/**
 * What the server keeps. Server only — never pass this to a client component.
 * Django: store the password encrypted (e.g. Fernet / AES-GCM, key in an env var, not in the database),
 * never hashed — it has to be shown again.
 */
export interface StoredWalletEntry extends WalletEntry {
  password: string;
}
