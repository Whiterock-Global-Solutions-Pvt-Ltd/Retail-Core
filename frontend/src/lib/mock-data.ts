/**
 * Sample data so the UI runs before the Django API is connected.
 * Replace these with fetches to your REST endpoints.
 */
import type { Business, CurrentUser, SalesRecord, Shop } from "@/types";

export const mockUser: CurrentUser = {
  id: "USR-001",
  fullName: "Siva K.",
  role: "Super Admin",
  permissions: "*",
};

export const mockBusinesses: Business[] = [
  { id: "b1", name: "Super Mart" },
  { id: "b2", name: "Fresh Grocers" },
  { id: "b3", name: "Home & Kitchen" },
  { id: "b4", name: "Mobile Hub" },
];

export const mockShops: Shop[] = [
  { id: "s1", businessId: "b1", name: "Kandy Branch" },
  { id: "s2", businessId: "b1", name: "Galle Branch" },
  { id: "s3", businessId: "b2", name: "Colombo 05" },
  { id: "s4", businessId: "b2", name: "Nugegoda" },
  { id: "s5", businessId: "b3", name: "Kurunegala" },
  { id: "s6", businessId: "b4", name: "Negombo" },
];

export interface ShopRow {
  id: string;
  code: string;
  name: string;
  business: string;
  manager: string;
  phone: string;
  opens: string;
  closes: string;
  status: "Active" | "Inactive";
  createdAt: string;
}

export const mockShopRows: ShopRow[] = [
  { id: "1", code: "SM-001", name: "Kandy Branch", business: "Super Mart", manager: "Nimal Perera", phone: "077 123 4567", opens: "8:00 AM", closes: "9:00 PM", status: "Active", createdAt: "2026-01-12" },
  { id: "2", code: "SM-002", name: "Galle Branch", business: "Super Mart", manager: "Kasun Dias", phone: "077 234 5678", opens: "8:00 AM", closes: "9:00 PM", status: "Active", createdAt: "2026-02-03" },
  { id: "3", code: "FG-001", name: "Colombo 05", business: "Fresh Grocers", manager: "Anushka Rajapaksha", phone: "071 345 6789", opens: "7:30 AM", closes: "10:00 PM", status: "Active", createdAt: "2026-02-18" },
  { id: "4", code: "FG-002", name: "Nugegoda", business: "Fresh Grocers", manager: "Tharindu Silva", phone: "071 456 7890", opens: "7:30 AM", closes: "10:00 PM", status: "Active", createdAt: "2026-03-02" },
  { id: "5", code: "HK-001", name: "Kurunegala", business: "Home & Kitchen", manager: "Sachini Mendis", phone: "076 567 8901", opens: "9:00 AM", closes: "7:00 PM", status: "Active", createdAt: "2026-03-21" },
  { id: "6", code: "MH-001", name: "Negombo", business: "Mobile Hub", manager: "Dilan Senanayake", phone: "075 789 0123", opens: "9:30 AM", closes: "8:30 PM", status: "Inactive", createdAt: "2026-05-05" },
];

export const PAGE_SIZE = 8;
export const REFUND_WARN_RATIO = 0.05;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const SAMPLE_SALES: SalesRecord[] = [
  { id: "SR-10482", date: "2026-11-16", shop: "Kandy Branch", biz: "Super Mart", cash: 112400, card: 98600, other: 12500, refund: 1200, txns: 214, by: "Nimal P.", status: "Pending" },
  { id: "SR-10481", date: "2026-11-16", shop: "Colombo 05", biz: "Fresh Grocers", cash: 84200, card: 102300, other: 8000, refund: 0, txns: 188, by: "Anushka R.", status: "Approved" },
  { id: "SR-10480", date: "2026-11-16", shop: "Galle Branch", biz: "Super Mart", cash: 76900, card: 81450, other: 5200, refund: 850, txns: 160, by: "Kasun D.", status: "Approved" },
  { id: "SR-10479", date: "2026-11-16", shop: "Negombo", biz: "Mobile Hub", cash: 45000, card: 138000, other: 0, refund: 12000, txns: 22, by: "Dilan S.", status: "Rejected" },
  { id: "SR-10478", date: "2026-11-16", shop: "Kurunegala", biz: "Home & Kitchen", cash: 38600, card: 54200, other: 3100, refund: 0, txns: 61, by: "Sachini M.", status: "Pending" },
  { id: "SR-10477", date: "2026-11-15", shop: "Kandy Branch", biz: "Super Mart", cash: 108700, card: 95100, other: 11800, refund: 400, txns: 207, by: "Nimal P.", status: "Approved" },
  { id: "SR-10476", date: "2026-11-15", shop: "Nugegoda", biz: "Fresh Grocers", cash: 69300, card: 88900, other: 6400, refund: 0, txns: 171, by: "Tharindu S.", status: "Approved" },
  { id: "SR-10475", date: "2026-11-15", shop: "Colombo 05", biz: "Fresh Grocers", cash: 81000, card: 97250, other: 7700, refund: 1500, txns: 182, by: "Anushka R.", status: "Approved" },
  { id: "SR-10474", date: "2026-11-14", shop: "Galle Branch", biz: "Super Mart", cash: 72100, card: 79800, other: 4600, refund: 0, txns: 152, by: "Kasun D.", status: "Approved" },
  { id: "SR-10473", date: "2026-11-14", shop: "Negombo", biz: "Mobile Hub", cash: 51200, card: 126500, other: 0, refund: 0, txns: 25, by: "Dilan S.", status: "Approved" },
];

export const salesTotal = (r: Pick<SalesRecord, "cash" | "card" | "other">) => r.cash + r.card + r.other;

export const formatLKR = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export const formatMonth = (yyyyMm: string) =>
  new Date(`${yyyyMm}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

/** Today's date as YYYY-MM-DD in the user's local time zone. */
export function todayISO(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function nextRecordId(records: SalesRecord[]): string {
  const max = records.reduce((m, r) => Math.max(m, parseInt(r.id.replace(/\D/g, ""), 10) || 0), 10000);
  return `SR-${max + 1}`;
}
