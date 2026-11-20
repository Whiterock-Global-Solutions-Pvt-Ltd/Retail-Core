/**
 * Sample data so the UI runs before the Django API is connected.
 * Replace these with fetches to your REST endpoints.
 */
import type { Business, CurrentUser, SalesRecord, Shop } from "@/types";
import { dayOfWeek } from "@/lib/dates";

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

/** Full shop record used by Shop Management (list, details, add/edit). */
export interface ShopRecord {
  id: string;
  code: string;
  name: string;
  businessId: string;
  business: string;
  manager: string;
  phone: string;
  email?: string;
  address?: string;
  city: string;
  /** 24h "HH:mm" */
  openingTime: string;
  /** 24h "HH:mm" */
  closingTime: string;
  workingDays: string[];
  /** yyyy-mm-dd */
  openingDate?: string;
  status: "Active" | "Inactive";
  notes?: string;
  /** yyyy-mm-dd or ISO date */
  createdAt: string;
  createdBy: string;
}

const MON_SAT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EVERY_DAY = [...MON_SAT, "Sun"];

/** Same ids as mockShops (s1…s6) and mockBusinesses (b1…b4). */
export const mockShopRecords: ShopRecord[] = [
  { id: "s1", code: "SM-001", name: "Kandy Branch", businessId: "b1", business: "Super Mart", manager: "Nimal Perera", phone: "077 123 4567", email: "kandy@supermart.lk", address: "45 Peradeniya Road", city: "Kandy", openingTime: "08:00", closingTime: "21:00", workingDays: EVERY_DAY, openingDate: "2021-03-15", status: "Active", createdAt: "2026-01-12", createdBy: "Siva K." },
  { id: "s2", code: "SM-002", name: "Galle Branch", businessId: "b1", business: "Super Mart", manager: "Kasun Dias", phone: "077 234 5678", email: "galle@supermart.lk", address: "12 Wakwella Road", city: "Galle", openingTime: "08:00", closingTime: "21:00", workingDays: EVERY_DAY, openingDate: "2022-06-01", status: "Active", createdAt: "2026-02-03", createdBy: "Siva K." },
  { id: "s3", code: "FG-001", name: "Colombo 05", businessId: "b2", business: "Fresh Grocers", manager: "Anushka Rajapaksha", phone: "071 345 6789", email: "col05@freshgrocers.lk", address: "88 Havelock Road", city: "Colombo", openingTime: "07:30", closingTime: "22:00", workingDays: EVERY_DAY, openingDate: "2020-11-20", status: "Active", notes: "Fresh produce delivery arrives at 6:30 AM.", createdAt: "2026-02-18", createdBy: "Siva K." },
  { id: "s4", code: "FG-002", name: "Nugegoda", businessId: "b2", business: "Fresh Grocers", manager: "Tharindu Silva", phone: "071 456 7890", address: "150 High Level Road", city: "Nugegoda", openingTime: "07:30", closingTime: "22:00", workingDays: EVERY_DAY, openingDate: "2023-04-10", status: "Active", createdAt: "2026-03-02", createdBy: "Siva K." },
  { id: "s5", code: "HK-001", name: "Kurunegala", businessId: "b3", business: "Home & Kitchen", manager: "Sachini Mendis", phone: "076 567 8901", address: "21 Colombo Road", city: "Kurunegala", openingTime: "09:00", closingTime: "19:00", workingDays: MON_SAT, openingDate: "2023-01-05", status: "Active", createdAt: "2026-03-21", createdBy: "Siva K." },
  { id: "s6", code: "MH-001", name: "Negombo", businessId: "b4", business: "Mobile Hub", manager: "Dilan Senanayake", phone: "075 789 0123", email: "negombo@mobilehub.lk", address: "5 Main Street", city: "Negombo", openingTime: "09:30", closingTime: "20:30", workingDays: MON_SAT, openingDate: "2023-08-12", status: "Inactive", notes: "Closed for renovation until further notice.", createdAt: "2026-05-05", createdBy: "Siva K." },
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

/* ------------------------------------------------------------------ */
/* Suppliers                                                           */
/* ------------------------------------------------------------------ */

export interface SupplierRecord {
  /** Auto-generated, e.g. "SUP-001" */
  id: string;
  /** Trading name the team uses day to day */
  name: string;
  /** Registered company name */
  company: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  city: string;
  category: string;
  taxNumber?: string;
  paymentTerms: string;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  status: "Active" | "Inactive";
  notes?: string;
  /** yyyy-mm-dd */
  createdAt: string;
  createdBy: string;
}

export type PurchaseStatus = "Pending" | "Partly paid" | "Paid" | "Overdue";

export interface SupplierPurchase {
  /** Purchase order number, e.g. "PO-1014" */
  id: string;
  supplierId: string;
  date: string;
  dueDate: string;
  shop: string;
  items: number;
  total: number;
  paid: number;
  status: PurchaseStatus;
}

export type PaymentMethod = "Cash" | "Bank transfer" | "Cheque";

export interface SupplierPayment {
  id: string;
  supplierId: string;
  /** Purchase order this payment was made against */
  purchaseId: string;
  date: string;
  amount: number;
  method: PaymentMethod;
    /** Cheque number or bank transfer reference */
  reference?: string;
  /** Receipts, bank slips or cheque copies */
  attachments?: PaymentAttachment[];
  recordedBy: string;
}

/** A file attached to a supplier payment */
export interface PaymentAttachment {
  name: string;
  sizeKb: number;
}

export interface SupplierProduct {
  supplierId: string;
  sku: string;
  name: string;
  unit: string;
  lastCost: number;
  lastSupplied: string;
}

export interface SupplierDocument {
  id: string;
  supplierId: string;
  name: string;
  sizeKb: number;
  uploadedAt: string;
  uploadedBy: string;
}

/** One product on a purchase order. */
export interface PurchaseLine {
  productId: string;
  name: string;
  quantity: number;
  /** Cost price per unit */
  unitCost: number;
}

export interface SupplierPurchase {
  /** Purchase order number, e.g. "PO-1014" */
  id: string;
  supplierId: string;
  date: string;
  /** Worked out from the supplier's payment terms when the order is created */
  dueDate: string;
  shop: string;
  shopId?: string;
  /** Total quantity of all lines */
  items: number;
  total: number;
  paid: number;
  /** Stored for old data only. Pages use purchaseStatus(), which works it out from the balance and due date. */
  status: PurchaseStatus;
  /** The products on the order (older sample orders have none) */
  lines?: PurchaseLine[];
  /** false = ordered, goods not received yet. Missing = received (older sample orders). */
  received?: boolean;
  receivedAt?: string;
  receivedBy?: string;
  notes?: string;
  createdBy?: string;
}

export const mockSupplierRecords: SupplierRecord[] = [
  { id: "SUP-001", name: "Lanka Fresh", company: "Lanka Fresh Distributors (Pvt) Ltd", contactPerson: "Ruwan Fernando", phone: "011 245 6789", email: "orders@lankafresh.lk", address: "120 Baseline Road", city: "Colombo", category: "Groceries & FMCG", taxNumber: "PV 00123456", paymentTerms: "Net 30 days", bankName: "Bank of Ceylon", bankAccountName: "Lanka Fresh Distributors (Pvt) Ltd", bankAccountNumber: "0071234521", status: "Active", notes: "Deliveries on Mondays and Thursdays. Call 1 day ahead for large orders.", createdAt: "2026-01-15", createdBy: "Siva K." },
  { id: "SUP-002", name: "Hill Country Veg", company: "Hill Country Vegetables", contactPerson: "Saman Kumara", phone: "077 812 3456", city: "Nuwara Eliya", category: "Fresh produce", paymentTerms: "Cash on delivery", status: "Active", createdAt: "2026-02-02", createdBy: "Siva K." },
  { id: "SUP-003", name: "Ruhuna Rice", company: "Ruhuna Rice Mills (Pvt) Ltd", contactPerson: "Chaminda Jayawardena", phone: "041 222 7788", email: "sales@ruhunarice.lk", address: "45 Akuressa Road", city: "Matara", category: "Groceries & FMCG", taxNumber: "PV 00456789", paymentTerms: "Net 14 days", bankName: "People's Bank", bankAccountName: "Ruhuna Rice Mills (Pvt) Ltd", bankAccountNumber: "1580012345678", status: "Active", createdAt: "2026-02-20", createdBy: "Siva K." },
  { id: "SUP-004", name: "Island Beverages", company: "Island Beverages (Pvt) Ltd", contactPerson: "Nadeesha Perera", phone: "011 278 9900", email: "trade@islandbev.lk", address: "9 Industrial Zone", city: "Biyagama", category: "Beverages", paymentTerms: "Net 30 days", status: "Active", createdAt: "2026-03-08", createdBy: "Siva K." },
  { id: "SUP-005", name: "Kitchen Pro", company: "Kitchen Pro Imports", contactPerson: "Fathima Rizwan", phone: "071 455 2211", email: "info@kitchenpro.lk", address: "33 Main Street", city: "Kurunegala", category: "Household & kitchenware", taxNumber: "PV 00789012", paymentTerms: "Net 45 days", bankName: "Commercial Bank", bankAccountName: "Kitchen Pro Imports", bankAccountNumber: "8001234567", status: "Active", createdAt: "2026-03-30", createdBy: "Siva K." },
  { id: "SUP-006", name: "TechLink", company: "TechLink Mobile Distributors", contactPerson: "Dinesh Wickramasinghe", phone: "076 330 4455", email: "dealers@techlink.lk", address: "77 Negombo Road", city: "Wattala", category: "Electronics & mobile", taxNumber: "PV 00901234", paymentTerms: "Advance payment", bankName: "Sampath Bank", bankAccountName: "TechLink Mobile Distributors", bankAccountNumber: "002910012345", status: "Active", createdAt: "2026-05-12", createdBy: "Siva K." },
  { id: "SUP-007", name: "EcoPack", company: "EcoPack Lanka", contactPerson: "Isuru Bandara", phone: "070 998 1122", city: "Gampaha", category: "Packaging", paymentTerms: "Net 30 days", status: "Inactive", notes: "Paused. Prices too high compared with other suppliers.", createdAt: "2026-06-01", createdBy: "Siva K." },
];

export const mockSupplierPurchases: SupplierPurchase[] = [
  { id: "PO-1001", supplierId: "SUP-001", date: "2026-09-05", dueDate: "2026-10-05", shop: "Kandy Branch", items: 42, total: 385000, paid: 385000, status: "Paid" },
  { id: "PO-1014", supplierId: "SUP-001", date: "2026-10-02", dueDate: "2026-11-01", shop: "Colombo 05", items: 36, total: 298500, paid: 150000, status: "Overdue" },
  { id: "PO-1027", supplierId: "SUP-001", date: "2026-11-03", dueDate: "2026-12-03", shop: "Galle Branch", items: 51, total: 412750, paid: 0, status: "Pending" },
  { id: "PO-1019", supplierId: "SUP-002", date: "2026-10-20", dueDate: "2026-10-20", shop: "Colombo 05", items: 18, total: 86400, paid: 86400, status: "Paid" },
  { id: "PO-1031", supplierId: "SUP-002", date: "2026-11-12", dueDate: "2026-11-12", shop: "Nugegoda", items: 22, total: 94250, paid: 94250, status: "Paid" },
  { id: "PO-1022", supplierId: "SUP-003", date: "2026-10-25", dueDate: "2026-11-08", shop: "Kandy Branch", items: 12, total: 540000, paid: 300000, status: "Overdue" },
    // Ordered but not delivered yet: "Mark as received" adds the 520 bottles to stock
  { id: "PO-1025", supplierId: "SUP-004", date: "2026-11-01", dueDate: "2026-12-01", shop: "Galle Branch", shopId: "s2", items: 520, total: 176800, paid: 0, status: "Pending", received: false, lines: [{ productId: "PRD-0003", name: "Elephant House Ginger Beer 1.5L", quantity: 520, unitCost: 340 }] },
  { id: "PO-1009", supplierId: "SUP-005", date: "2026-09-18", dueDate: "2026-11-02", shop: "Kurunegala", items: 64, total: 623400, paid: 623400, status: "Paid" },
  { id: "PO-1029", supplierId: "SUP-006", date: "2026-11-08", dueDate: "2026-11-08", shop: "Negombo", items: 15, total: 1250000, paid: 1250000, status: "Paid" },
];

export const mockSupplierPayments: SupplierPayment[] = [
  { id: "PAY-501", supplierId: "SUP-001", purchaseId: "PO-1001", date: "2026-10-01", amount: 385000, method: "Bank transfer", reference: "BOC-TRF-88123", recordedBy: "Siva K." },
  { id: "PAY-512", supplierId: "SUP-001", purchaseId: "PO-1014", date: "2026-10-28", amount: 150000, method: "Cheque", reference: "CHQ 004512", recordedBy: "Siva K." },
  { id: "PAY-515", supplierId: "SUP-002", purchaseId: "PO-1019", date: "2026-10-20", amount: 86400, method: "Cash", recordedBy: "Anushka R." },
  { id: "PAY-520", supplierId: "SUP-002", purchaseId: "PO-1031", date: "2026-11-12", amount: 94250, method: "Cash", recordedBy: "Tharindu S." },
  { id: "PAY-517", supplierId: "SUP-003", purchaseId: "PO-1022", date: "2026-11-05", amount: 300000, method: "Bank transfer", reference: "PB-TRF-55410", recordedBy: "Siva K." },
  { id: "PAY-510", supplierId: "SUP-005", purchaseId: "PO-1009", date: "2026-10-30", amount: 623400, method: "Bank transfer", reference: "COM-TRF-12077", recordedBy: "Siva K." },
  { id: "PAY-519", supplierId: "SUP-006", purchaseId: "PO-1029", date: "2026-11-07", amount: 1250000, method: "Bank transfer", reference: "SMP-TRF-90031", recordedBy: "Siva K." },
];

export const mockSupplierProducts: SupplierProduct[] = [
  { supplierId: "SUP-001", sku: "GR-1001", name: "Full cream milk powder 400 g", unit: "Pack", lastCost: 1150, lastSupplied: "2026-11-03" },
  { supplierId: "SUP-001", sku: "GR-1002", name: "White sugar 1 kg", unit: "Pack", lastCost: 285, lastSupplied: "2026-11-03" },
  { supplierId: "SUP-001", sku: "GR-1003", name: "Red dhal 1 kg", unit: "Pack", lastCost: 340, lastSupplied: "2026-10-02" },
  { supplierId: "SUP-001", sku: "GR-1004", name: "Tea leaves 200 g", unit: "Pack", lastCost: 520, lastSupplied: "2026-10-02" },
  { supplierId: "SUP-002", sku: "FP-2001", name: "Carrots", unit: "kg", lastCost: 380, lastSupplied: "2026-11-12" },
  { supplierId: "SUP-002", sku: "FP-2002", name: "Leeks", unit: "kg", lastCost: 290, lastSupplied: "2026-11-12" },
  { supplierId: "SUP-002", sku: "FP-2003", name: "Green beans", unit: "kg", lastCost: 450, lastSupplied: "2026-10-20" },
  { supplierId: "SUP-003", sku: "GR-3001", name: "Samba rice 5 kg", unit: "Bag", lastCost: 1450, lastSupplied: "2026-10-25" },
  { supplierId: "SUP-003", sku: "GR-3002", name: "Nadu rice 5 kg", unit: "Bag", lastCost: 1180, lastSupplied: "2026-10-25" },
  { supplierId: "SUP-003", sku: "GR-3003", name: "Red raw rice 5 kg", unit: "Bag", lastCost: 1320, lastSupplied: "2026-10-25" },
  { supplierId: "SUP-004", sku: "BV-4001", name: "Orange soda 1.5 L", unit: "Bottle", lastCost: 330, lastSupplied: "2026-11-01" },
  { supplierId: "SUP-004", sku: "BV-4002", name: "Mineral water 1 L", unit: "Bottle", lastCost: 95, lastSupplied: "2026-11-01" },
  { supplierId: "SUP-005", sku: "HK-5001", name: "Non-stick frying pan 26 cm", unit: "Piece", lastCost: 3850, lastSupplied: "2026-09-18" },
  { supplierId: "SUP-005", sku: "HK-5002", name: "Stainless steel pot set", unit: "Set", lastCost: 12500, lastSupplied: "2026-09-18" },
  { supplierId: "SUP-006", sku: "MB-6001", name: "Phone charger 20 W", unit: "Piece", lastCost: 2350, lastSupplied: "2026-11-08" },
  { supplierId: "SUP-006", sku: "MB-6002", name: "Wireless earbuds", unit: "Piece", lastCost: 6900, lastSupplied: "2026-11-08" },
];

export const mockSupplierDocuments: SupplierDocument[] = [
  { id: "DOC-01", supplierId: "SUP-001", name: "Business registration certificate.pdf", sizeKb: 420, uploadedAt: "2026-01-15", uploadedBy: "Siva K." },
  { id: "DOC-02", supplierId: "SUP-001", name: "Price list Nov 2026.xlsx", sizeKb: 86, uploadedAt: "2026-11-01", uploadedBy: "Siva K." },
  { id: "DOC-03", supplierId: "SUP-003", name: "BR certificate.pdf", sizeKb: 380, uploadedAt: "2026-02-20", uploadedBy: "Siva K." },
  { id: "DOC-04", supplierId: "SUP-006", name: "Distributor agreement.pdf", sizeKb: 1240, uploadedAt: "2026-05-12", uploadedBy: "Siva K." },
];


/* ------------------------------------------------------------------ */
/* Expenses                                                            */
/* ------------------------------------------------------------------ */

export type ExpenseStatus = "Pending" | "Approved" | "Rejected";
export type ExpensePaymentMethod = "Cash" | "Card" | "Bank transfer" | "Other";

export interface ExpenseAttachment {
  name: string;
  sizeKb: number;
  /** The receipt/invoice, or any other supporting document */
  kind: "Receipt" | "Document";
}

export interface ExpenseRecord {
  /** Auto-generated, e.g. "EXP-0012" */
  id: string;
  businessId: string;
  shopId: string;
  /** yyyy-mm-dd */
  date: string;
  category: string;
  description: string;
  amount: number;
  paymentMethod: ExpensePaymentMethod;
  paidTo: string;
  invoiceNumber?: string;
  attachments: ExpenseAttachment[];
  submittedBy: string;
  /** ISO date-time */
  submittedAt: string;
  status: ExpenseStatus;
  managerComments?: string;
  notes?: string;
}

export interface ExpenseCategory {
  name: string;
  /** Default categories can be turned off but not deleted */
  isDefault: boolean;
  active: boolean;
}

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity",
  "Water",
  "Staff Wages",
  "Fuel",
  "Shop Maintenance",
  "Internet",
  "Transportation",
  "Equipment",
  "Office Expenses",
];

export const mockExpenseCategories: ExpenseCategory[] = [
  ...DEFAULT_EXPENSE_CATEGORIES.map((name) => ({ name, isDefault: true, active: true })),
  { name: "Security", isDefault: false, active: true },
];

const receipt = (name: string, sizeKb = 240): ExpenseAttachment => ({ name, sizeKb, kind: "Receipt" });

export const mockExpenses: ExpenseRecord[] = [
  { id: "EXP-0001", businessId: "b1", shopId: "s1", date: "2026-10-01", category: "Rent", description: "October shop rent", amount: 185000, paymentMethod: "Bank transfer", paidTo: "K. Wijesinghe (landlord)", invoiceNumber: "RENT-OCT-26", attachments: [receipt("Rent receipt Oct.pdf")], submittedBy: "Nimal P.", submittedAt: "2026-10-01T10:15:00+05:30", status: "Approved", managerComments: "OK." },
  { id: "EXP-0002", businessId: "b1", shopId: "s2", date: "2026-10-03", category: "Electricity", description: "CEB bill – September usage", amount: 42350, paymentMethod: "Card", paidTo: "Ceylon Electricity Board", invoiceNumber: "CEB-77120345", attachments: [receipt("CEB bill Sep.jpg", 310)], submittedBy: "Kasun D.", submittedAt: "2026-10-03T16:40:00+05:30", status: "Approved" },
  { id: "EXP-0003", businessId: "b2", shopId: "s3", date: "2026-10-05", category: "Staff Wages", description: "Part-time cashier wages, week 1", amount: 36000, paymentMethod: "Cash", paidTo: "Part-time staff (3)", attachments: [receipt("Wage sheet week 1.xlsx", 45)], submittedBy: "Anushka R.", submittedAt: "2026-10-05T19:05:00+05:30", status: "Approved" },
  { id: "EXP-0004", businessId: "b2", shopId: "s4", date: "2026-10-09", category: "Shop Maintenance", description: "Freezer compressor repair", amount: 27500, paymentMethod: "Cash", paidTo: "Cool Tech Repairs", invoiceNumber: "CT-2291", attachments: [receipt("Repair invoice.pdf"), { name: "Freezer photo.jpg", sizeKb: 1800, kind: "Document" }], submittedBy: "Tharindu S.", submittedAt: "2026-10-09T13:20:00+05:30", status: "Approved", managerComments: "Get 2 quotes next time for repairs over 25,000." },
  { id: "EXP-0005", businessId: "b3", shopId: "s5", date: "2026-10-12", category: "Transportation", description: "Lorry hire – stock transfer from Colombo", amount: 18500, paymentMethod: "Cash", paidTo: "Ranjith Transport", attachments: [], submittedBy: "Sachini M.", submittedAt: "2026-10-12T18:30:00+05:30", status: "Rejected", managerComments: "No receipt attached. Please resubmit with the hire receipt." },
  { id: "EXP-0006", businessId: "b4", shopId: "s6", date: "2026-10-15", category: "Internet", description: "Fibre connection – October", amount: 6990, paymentMethod: "Card", paidTo: "SLT-Mobitel", invoiceNumber: "SLT-552190", attachments: [receipt("SLT bill Oct.pdf", 120)], submittedBy: "Dilan S.", submittedAt: "2026-10-15T11:00:00+05:30", status: "Approved" },
  { id: "EXP-0007", businessId: "b1", shopId: "s1", date: "2026-10-20", category: "Fuel", description: "Delivery van diesel", amount: 15800, paymentMethod: "Cash", paidTo: "Lanka IOC – Peradeniya", attachments: [receipt("Fuel bill.jpg", 380)], submittedBy: "Nimal P.", submittedAt: "2026-10-20T08:45:00+05:30", status: "Approved" },
  { id: "EXP-0008", businessId: "b1", shopId: "s1", date: "2026-11-01", category: "Rent", description: "November shop rent", amount: 185000, paymentMethod: "Bank transfer", paidTo: "K. Wijesinghe (landlord)", invoiceNumber: "RENT-NOV-26", attachments: [receipt("Rent receipt Nov.pdf")], submittedBy: "Nimal P.", submittedAt: "2026-11-01T10:05:00+05:30", status: "Approved" },
  { id: "EXP-0009", businessId: "b2", shopId: "s3", date: "2026-11-04", category: "Water", description: "Water board bill – October", amount: 4820, paymentMethod: "Cash", paidTo: "NWSDB", invoiceNumber: "WB-1029381", attachments: [receipt("Water bill.jpg", 290)], submittedBy: "Anushka R.", submittedAt: "2026-11-04T17:10:00+05:30", status: "Approved" },
  { id: "EXP-0010", businessId: "b3", shopId: "s5", date: "2026-11-06", category: "Equipment", description: "New barcode scanner for till 2", amount: 24900, paymentMethod: "Card", paidTo: "Tech World Kurunegala", invoiceNumber: "TW-88412", attachments: [receipt("Scanner invoice.pdf"), { name: "Warranty card.pdf", sizeKb: 95, kind: "Document" }], submittedBy: "Sachini M.", submittedAt: "2026-11-06T14:25:00+05:30", status: "Approved" },
  { id: "EXP-0011", businessId: "b1", shopId: "s2", date: "2026-11-10", category: "Shop Maintenance", description: "Repaint shop front", amount: 68000, paymentMethod: "Bank transfer", paidTo: "Galle Paint Works", invoiceNumber: "GPW-0417", attachments: [receipt("Painting quote.pdf")], submittedBy: "Kasun D.", submittedAt: "2026-11-10T12:00:00+05:30", status: "Pending" },
  { id: "EXP-0012", businessId: "b4", shopId: "s6", date: "2026-11-12", category: "Office Expenses", description: "Receipt printer paper rolls (50)", amount: 7250, paymentMethod: "Cash", paidTo: "Stationery Hub Negombo", attachments: [receipt("Stationery bill.jpg", 210)], submittedBy: "Dilan S.", submittedAt: "2026-11-12T16:35:00+05:30", status: "Pending" },
  { id: "EXP-0013", businessId: "b2", shopId: "s4", date: "2026-11-14", category: "Security", description: "Night security – first half of November", amount: 32000, paymentMethod: "Bank transfer", paidTo: "SafeGuard Services", invoiceNumber: "SG-NOV-1", attachments: [receipt("Security invoice.pdf")], submittedBy: "Tharindu S.", submittedAt: "2026-11-14T09:30:00+05:30", status: "Pending", notes: "Contract renews in December." },
  { id: "EXP-0014", businessId: "b1", shopId: "s1", date: "2026-11-15", category: "Electricity", description: "CEB bill – October usage", amount: 51870, paymentMethod: "Card", paidTo: "Ceylon Electricity Board", invoiceNumber: "CEB-77120399", attachments: [receipt("CEB bill Oct.jpg", 300)], submittedBy: "Nimal P.", submittedAt: "2026-11-15T15:50:00+05:30", status: "Pending" },
];


/* ------------------------------------------------------------------ */
/* Staff attendance                                                    */
/* ------------------------------------------------------------------ */

export interface Employee {
  /** e.g. "EMP-001" */
  id: string;
  name: string;
  /** Unique code used to clock in/out (the "employee share code") */
  shareCode: string;
  role: string;
  businessId: string;
  shopId: string;
  /** Hourly wage in LKR */
  hourlyRate: number;
  /** Usual shift, 24h "HH:mm" */
  shiftStart: string;
  shiftEnd: string;
  /** Working days, 0 = Sunday … 6 = Saturday */
  workDays: number[];
  status: "Active" | "Inactive";
}

export type AttendanceStatus = "Present" | "Late" | "Half-day" | "Absent" | "Holiday";
export type ApprovalStatus = "Pending" | "Approved" | "Rejected";

/** One line in a record's change history (audit trail). */
export interface AuditEntry {
  /** ISO date-time */
  at: string;
  by: string;
  change: string;
}

export interface AttendanceRecord {
  /** e.g. "ATT-0001" */
  id: string;
  employeeId: string;
  businessId: string;
  shopId: string;
  /** yyyy-mm-dd */
  date: string;
  clockIn?: string;
  clockOut?: string;
  breakMinutes: number;
  status: AttendanceStatus;
  /** Working hours approval by a manager */
  approval: ApprovalStatus;
  notes?: string;
  submittedBy: string;
  history: AuditEntry[];
}

export type ShiftStatus = "Scheduled" | "Completed" | "Missed" | "Cancelled";

export interface RotaShift {
  /** e.g. "ROT-0001" */
  id: string;
  employeeId: string;
  businessId: string;
  shopId: string;
  /** Monday of the week */
  weekStart: string;
  date: string;
  start: string;
  end: string;
  breakMinutes: number;
  status: ShiftStatus;
  assignedBy: string;
}

export type HolidayType = "Annual leave" | "Sick leave" | "Casual leave" | "Public holiday" | "Unpaid leave";

export interface HolidayRecord {
  /** e.g. "HOL-001" */
  id: string;
  employeeId: string;
  businessId: string;
  shopId: string;
  type: HolidayType;
  startDate: string;
  endDate: string;
  reason: string;
  notes?: string;
  status: ApprovalStatus;
}

export type WageApprovalStatus = "Draft" | "Pending" | "Approved";

export interface SalaryAdvance {
  employeeId: string;
  /** yyyy-mm */
  period: string;
  amount: number;
}

export const mockEmployees: Employee[] = [
  { id: "EMP-001", name: "Nimal Perera", shareCode: "SC-1001", role: "Branch Manager", businessId: "b1", shopId: "s1", hourlyRate: 750, shiftStart: "08:00", shiftEnd: "17:00", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-002", name: "Kamala Silva", shareCode: "SC-1002", role: "Cashier", businessId: "b1", shopId: "s1", hourlyRate: 450, shiftStart: "08:00", shiftEnd: "17:00", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-003", name: "Kasun Dias", shareCode: "SC-1003", role: "Branch Manager", businessId: "b1", shopId: "s2", hourlyRate: 750, shiftStart: "08:30", shiftEnd: "17:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-004", name: "Ishara Fernando", shareCode: "SC-1004", role: "Cashier", businessId: "b1", shopId: "s2", hourlyRate: 450, shiftStart: "12:00", shiftEnd: "21:00", workDays: [0, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-005", name: "Anushka Rajapaksha", shareCode: "SC-1005", role: "Branch Manager", businessId: "b2", shopId: "s3", hourlyRate: 750, shiftStart: "07:30", shiftEnd: "16:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-006", name: "Mohamed Rizwan", shareCode: "SC-1006", role: "Stock Keeper", businessId: "b2", shopId: "s3", hourlyRate: 500, shiftStart: "07:30", shiftEnd: "16:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-007", name: "Tharindu Silva", shareCode: "SC-1007", role: "Branch Manager", businessId: "b2", shopId: "s4", hourlyRate: 700, shiftStart: "07:30", shiftEnd: "16:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-008", name: "Sachini Mendis", shareCode: "SC-1008", role: "Branch Manager", businessId: "b3", shopId: "s5", hourlyRate: 700, shiftStart: "09:00", shiftEnd: "18:00", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-009", name: "Dilan Senanayake", shareCode: "SC-1009", role: "Branch Manager", businessId: "b4", shopId: "s6", hourlyRate: 700, shiftStart: "09:30", shiftEnd: "18:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-010", name: "Pradeep Kumara", shareCode: "SC-1010", role: "Sales Assistant", businessId: "b4", shopId: "s6", hourlyRate: 420, shiftStart: "09:30", shiftEnd: "18:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
];

export const mockHolidays: HolidayRecord[] = [
  { id: "HOL-001", employeeId: "EMP-002", businessId: "b1", shopId: "s1", type: "Annual leave", startDate: "2026-10-20", endDate: "2026-10-22", reason: "Family function in Matara", status: "Approved" },
  { id: "HOL-002", employeeId: "EMP-006", businessId: "b2", shopId: "s3", type: "Sick leave", startDate: "2026-11-03", endDate: "2026-11-04", reason: "Fever", notes: "Medical certificate received.", status: "Approved" },
  { id: "HOL-003", employeeId: "EMP-008", businessId: "b3", shopId: "s5", type: "Sick leave", startDate: "2026-10-14", endDate: "2026-10-14", reason: "Not feeling well", notes: "No medical certificate given.", status: "Rejected" },
  { id: "HOL-004", employeeId: "EMP-010", businessId: "b4", shopId: "s6", type: "Casual leave", startDate: "2026-11-20", endDate: "2026-11-20", reason: "Personal work at the bank", status: "Pending" },
  { id: "HOL-005", employeeId: "EMP-004", businessId: "b1", shopId: "s2", type: "Annual leave", startDate: "2026-11-24", endDate: "2026-11-28", reason: "Trip to Jaffna with family", status: "Pending" },
];

/* --- Generated attendance and rota (same result every time) --- */

/** Repeatable "random" number 0–1 from a text seed, so mock data never changes between reloads. */
function seeded(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/** addMinutes("08:00", 75) → "09:15" */
function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

const MANAGER_BY_SHOP: Record<string, string> = {
  s1: "Nimal Perera",
  s2: "Kasun Dias",
  s3: "Anushka Rajapaksha",
  s4: "Tharindu Silva",
  s5: "Sachini Mendis",
  s6: "Dilan Senanayake",
};

/** Last day the mock data has attendance for. Later dates are "the future". */
export const MOCK_DATA_UNTIL = "2026-11-16";
const MOCK_DATA_FROM = "2026-10-01";

function onApprovedHoliday(employeeId: string, date: string) {
  return mockHolidays.some(
    (h) => h.employeeId === employeeId && h.status === "Approved" && date >= h.startDate && date <= h.endDate,
  );
}

function generateAttendance(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  for (let date = MOCK_DATA_FROM; date <= MOCK_DATA_UNTIL; date = addDays(date, 1)) {
    for (const e of mockEmployees) {
      if (!e.workDays.includes(dayOfWeek(date))) continue;
      const r = seeded(e.id + date);
      const r2 = seeded(date + e.id + "out");
      const by = MANAGER_BY_SHOP[e.shopId];
      const base = { employeeId: e.id, businessId: e.businessId, shopId: e.shopId, date, submittedBy: by };
      const id = `ATT-${String(records.length + 1).padStart(4, "0")}`;
      const approval: ApprovalStatus = date < "2026-11-10" ? "Approved" : r2 > 0.95 ? "Rejected" : "Pending";
      const created = (time: string): AuditEntry => ({ at: `${date}T${time}:00+05:30`, by, change: "Record created" });

      if (onApprovedHoliday(e.id, date)) {
        records.push({ ...base, id, breakMinutes: 0, status: "Holiday", approval: "Approved", history: [created("09:00")] });
        continue;
      }
      if (r < 0.04) {
        records.push({ ...base, id, breakMinutes: 0, status: "Absent", approval, notes: "Did not inform the branch.", history: [created(e.shiftEnd)] });
        continue;
      }

      let status: AttendanceStatus = "Present";
      let clockIn = addMinutes(e.shiftStart, -Math.floor(r2 * 10));
      let clockOut = addMinutes(e.shiftEnd, Math.floor(r2 * 10));
      let breakMinutes = 60;
      let notes: string | undefined;

      if (r < 0.08) {
        status = "Half-day";
        clockIn = e.shiftStart;
        clockOut = addMinutes(e.shiftStart, 270);
        breakMinutes = 0;
        notes = "Left early (approved by manager).";
      } else if (r < 0.17) {
        status = "Late";
        clockIn = addMinutes(e.shiftStart, 12 + Math.floor(r2 * 30));
      }
      if (status !== "Half-day" && r2 < 0.25) {
        clockOut = addMinutes(e.shiftEnd, 60 + Math.floor(seeded(id) * 6) * 15);
        notes = "Stayed back for stock count.";
      }

      const history = [created(clockOut)];
      if (r2 > 0.5 && r2 < 0.53) {
        history.push({ at: `${addDays(date, 1)}T10:00:00+05:30`, by: "Siva K.", change: `Clock-out ${addMinutes(clockOut, -30)} → ${clockOut} (forgot to clock out)` });
      }
      records.push({
        ...base,
        id,
        clockIn,
        clockOut,
        breakMinutes,
        status,
        approval,
        notes: approval === "Rejected" ? "Clock-out time doesn't match the CCTV." : notes,
        history,
      });
    }
  }
  return records;
}

export const mockAttendance: AttendanceRecord[] = generateAttendance();

function generateRota(): RotaShift[] {
  const shifts: RotaShift[] = [];
  for (const weekStart of ["2026-11-09", "2026-11-16", "2026-11-23"]) {
    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i);
      for (const e of mockEmployees) {
        if (!e.workDays.includes(dayOfWeek(date)) || onApprovedHoliday(e.id, date)) continue;
        const att = mockAttendance.find((a) => a.employeeId === e.id && a.date === date);
        const status: ShiftStatus =
          date > MOCK_DATA_UNTIL ? "Scheduled" : att && att.status !== "Absent" ? "Completed" : "Missed";
        shifts.push({
          id: `ROT-${String(shifts.length + 1).padStart(4, "0")}`,
          employeeId: e.id,
          businessId: e.businessId,
          shopId: e.shopId,
          weekStart,
          date,
          start: e.shiftStart,
          end: e.shiftEnd,
          breakMinutes: 60,
          status,
          assignedBy: MANAGER_BY_SHOP[e.shopId],
        });
      }
    }
  }
  return shifts;
}

export const mockRota: RotaShift[] = generateRota();

/** Wage report approval per employee and month ("EMP-001|2026-10"). Missing = "Draft". */
export const mockWageApprovals: Record<string, WageApprovalStatus> = Object.fromEntries(
  mockEmployees.map((e) => [`${e.id}|2026-10`, e.id === "EMP-010" ? "Pending" : "Approved"]),
);

export const mockSalaryAdvances: SalaryAdvance[] = [
  { employeeId: "EMP-002", period: "2026-10", amount: 10000 },
  { employeeId: "EMP-006", period: "2026-11", amount: 15000 },
  { employeeId: "EMP-010", period: "2026-10", amount: 5000 },
];