/**
 * In-memory Password Wallet data (server only). Shop ids match mockShops (SHP-KAN-001…SHP-NEG-006).
 * Replace with GET /api/passwords/ — Django keeps the passwords encrypted and returns them only from
 * GET /api/passwords/<id>/reveal/ (permission-checked, audit-logged).
 * The passwords below are made-up samples.
 */
import type { StoredWalletEntry } from "@/types/passwords";

const entries: StoredWalletEntry[] = [
  { id: "PWD-0001", businessId: "b1", shopId: "SHP-KAN-001", name: "Uber Eats Manager", category: "Delivery platform", url: "https://merchants.ubereats.com", username: "kandy.store", email: "kandy.store@example.com", agentNumber: "UE-204518", siteNumber: "0031", password: "Ue!kandy-2026-Rk7", passwordChangedAt: "2026-09-14", createdAt: "2026-02-11T10:00:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0002", businessId: "b1", shopId: "SHP-KAN-001", name: "Shop Wi-Fi (staff)", category: "Wi-Fi / network", username: "KANDY-STAFF", email: "kandy.mart@example.com", agentNumber: "WIFI-KAN-01", siteNumber: "0001", password: "Mango#Tree#4471", notes: "Router is in the back office, above the safe.", passwordChangedAt: "2026-01-20", createdAt: "2026-01-20T09:00:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0003", businessId: "b1", name: "Company bank (online banking)", category: "Bank / payments", url: "https://www.example-bank.lk", username: "RC-0098812", email: "finance@ransiri.example.com", agentNumber: "CORP-55102", siteNumber: "HO-01", password: "Bk$9q2LmT!vz", notes: "OTP goes to the owner's phone. Finance team only.", passwordChangedAt: "2026-10-01", createdAt: "2026-01-05T08:30:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0004", businessId: "b1", shopId: "SHP-GAL-002", name: "CCTV recorder", category: "CCTV / alarm", url: "http://192.168.1.64", username: "admin", email: "galle.mart@example.com", agentNumber: "CCTV-7781", siteNumber: "0002", password: "Galle-Cam-5512", passwordChangedAt: "2026-03-02", createdAt: "2026-03-02T11:15:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0005", businessId: "b2", shopId: "SHP-COL-003", name: "Deliveroo Hub", category: "Delivery platform", url: "https://restaurant-hub.deliveroo.com", username: "colombo.fresh", email: "colombo.fresh@example.com", agentNumber: "DR-77120", siteNumber: "0457", password: "Droo*Col-88213", passwordChangedAt: "2026-11-02", createdAt: "2026-03-06T09:40:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0006", businessId: "b2", name: "Cargills supplier portal", category: "Supplier portal", url: "https://suppliers.example.lk", username: "b2-purchasing", email: "purchasing@helafresh.example.com", agentNumber: "SUP-3390", siteNumber: "HF-00", password: "Sup!Port4l-2026", notes: "Used to place weekly dry-goods orders.", passwordChangedAt: "2026-06-18", createdAt: "2026-04-01T14:00:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0007", businessId: "b2", shopId: "SHP-NUG-004", name: "Till back office", category: "POS / till", username: "manager", email: "nugegoda@helafresh.example.com", agentNumber: "POS-40912", siteNumber: "NUG-04", password: "Till-Nug-7781", passwordChangedAt: "2026-04-12", createdAt: "2026-04-12T10:30:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0008", businessId: "b3", name: "Electricity board account", category: "Utilities", url: "https://www.example-ceb.lk", username: "ACC 4471 2290 88", email: "accounts@nuwanhome.example.com", agentNumber: "CEB-8812", siteNumber: "KUR-05", password: "Ceb#Kur-2026", passwordChangedAt: "2026-08-25", createdAt: "2026-04-20T15:00:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0009", businessId: "b4", name: "Inland Revenue (tax filing)", category: "Government / tax", url: "https://www.example-ird.lk", username: "TIN 114 552 908", email: "tax@digimobile.example.com", agentNumber: "IRD-22019", siteNumber: "NEG-06", password: "Ird!Neg-55120", notes: "VAT returns are due on the 20th of each month.", passwordChangedAt: "2026-02-28", createdAt: "2026-05-10T09:20:00+05:30", createdBy: "Siva K." },
  { id: "PWD-0010", businessId: "b1", shopId: "SHP-GAL-002", name: "Bill payment terminal", category: "Other", url: "https://portal.example-paypoint.lk", username: "galle01", email: "galle.mart@example.com", agentNumber: "AG-118204", siteNumber: "0002", password: "Pay!Galle-4410", notes: "Helpdesk asks for the agent and site number before resetting.", passwordChangedAt: "2026-11-20", createdAt: "2026-05-02T10:00:00+05:30", createdBy: "Siva K." },
];

/**
 * Kept on globalThis so pages and server actions share ONE copy, and changes survive hot reloads.
 * Restarting the dev server resets it to the sample data. Bump the key (V2…) when the sample data changes.
 */
const holder = globalThis as typeof globalThis & { __retailcoreWalletV2?: StoredWalletEntry[] };

export const walletStore: StoredWalletEntry[] = (holder.__retailcoreWalletV2 ??= entries);
