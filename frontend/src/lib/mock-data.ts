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
  recordedBy: string;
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
  { id: "PO-1025", supplierId: "SUP-004", date: "2026-11-01", dueDate: "2026-12-01", shop: "Galle Branch", items: 30, total: 176800, paid: 0, status: "Pending" },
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