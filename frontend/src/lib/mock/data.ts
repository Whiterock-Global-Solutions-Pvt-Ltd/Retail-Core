/**
 * Sample data so the UI runs before the Django API is connected.
 * Replace these with fetches to your REST endpoints.
 */
import type { Business, CurrentUser, SalesRecord, Shop } from "@/types";
import { dayOfWeek } from "@/lib/utils/dates";
import { shopCode } from "@/lib/shops";
import type { ApprovalStatus, AttendanceRecord, AttendanceStatus, AuditEntry, Employee, HolidayRecord, RotaShift, SalaryAdvance, ShiftStatus, WageApprovalStatus } from "@/types/attendance";
import type { ExpenseAttachment, ExpenseCategory, ExpenseRecord } from "@/types/expenses";
import type { ShopRecord } from "@/types/shops";
import type { SupplierDocument, SupplierPayment, SupplierProduct, SupplierPurchase, SupplierRecord } from "@/types/suppliers";

export const mockUser: CurrentUser = {
  id: "USR-001",
  fullName: "Siva K.",
  role: "Super Admin",
  permissions: "*",
};

export const mockBusinesses: Business[] = [
  { id: "b1", name: "Ransiri Holdings" },
  { id: "b2", name: "Hela Fresh (Pvt) Ltd" },
  { id: "b3", name: "Nuwan Home Stores" },
  { id: "b4", name: "Digi Mobile (Pvt) Ltd" },
];

export const mockShops: Shop[] = [
  { id: "SHP-KAN-001", businessId: "b1", name: "Kandy City Mart" },
  { id: "SHP-GAL-002", businessId: "b1", name: "Galle Fort Mart" },
  { id: "SHP-COL-003", businessId: "b2", name: "Colombo Fresh Market" },
  { id: "SHP-NUG-004", businessId: "b2", name: "Nugegoda Fresh Market" },
  { id: "SHP-KUR-005", businessId: "b3", name: "Kurunegala Home Centre" },
  { id: "SHP-NEG-006", businessId: "b4", name: "Negombo Mobile Zone" },
];

/**
 * Cash expense categories for the daily report's dropdown. Custom ones added on the report
 * are kept here, so they show in the dropdown for every shop from then on.
 */
export const mockDailyExpenseCategories: string[] = ["Milk", "Sandwich", "Bestway", "Bread", "DFS", "Cake"];

const MON_SAT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EVERY_DAY = [...MON_SAT, "Sun"];

/** Same ids as mockShops (SHP-KAN-001…SHP-NEG-006) and mockBusinesses (b1…b4). */
export const mockShopRecords: ShopRecord[] = [
  { id: "SHP-KAN-001", name: "Kandy City Mart", businessId: "b1", business: "Ransiri Holdings", manager: "Nimal Perera", phone: "077 123 4567", otherPhones: ["081 222 3344"], email: "kandy@ransiri.lk", address: "45 Peradeniya Road", postalCode: "20000", city: "Kandy", openingTime: "08:00", closingTime: "21:00", workingDays: EVERY_DAY, openingDate: "2021-03-15", status: "Active",
    delivery: {
      customerDelivery: true,
      platforms: [{ platform: "Uber Eats", storeId: "UE-30117" }, { platform: "Own delivery" }],
      supplierDays: ["Mon", "Thu"],
      receiveFrom: "07:00",
      receiveTo: "11:00",
      receivingContact: "Nimal Perera",
      receivingPhone: "077 123 4567",
      instructions: "Park in the side lane; goods in through the store room door.",
    },
    waste: { method: "External", provider: "Kandy Municipal Waste", frequency: "Twice a week", storageLocation: "Covered bins behind the store room" },
    documents: [{ name: "Business registration certificate.pdf", type: "Business registration" }, { name: "Shop lease agreement 2024.docx", type: "Lease agreement" }, { name: "Trade licence 2026.pdf", type: "Trade licence" }, { name: "Shop front photo.jpg", type: "Shop photo" }],
    supplierIds: ["SUP-001", "SUP-002", "SUP-004"],
    createdAt: "2026-01-12", createdBy: "Siva K." },
  { id: "SHP-GAL-002", name: "Galle Fort Mart", businessId: "b1", business: "Ransiri Holdings", manager: "Kasun Dias", phone: "077 234 5678", email: "galle@ransiri.lk", address: "12 Wakwella Road", postalCode: "80000", city: "Galle", openingTime: "08:00", closingTime: "21:00", workingDays: EVERY_DAY, openingDate: "2022-06-01", status: "Active",
    delivery: {
      customerDelivery: true,
      platforms: [{ platform: "Uber Eats", storeId: "UE-30542" }, { platform: "Just Eat", storeId: "JE-77810" }],
      supplierDays: ["Tue", "Fri"],
      receiveFrom: "06:30",
      receiveTo: "10:30",
      receivingContact: "Kasun Dias",
      receivingPhone: "077 234 5678",
    },
    waste: { method: "Both", provider: "Southern Eco Collect", frequency: "Weekly", storageLocation: "Yard at the back of the shop", notes: "Cardboard is flattened and recycled in-house." },
    documents: [{ name: "Trade licence 2026.pdf", type: "Trade licence" }, { name: "Fire safety certificate.pdf", type: "Fire safety certificate" }],
    supplierIds: ["SUP-001", "SUP-004", "SUP-007"],
    createdAt: "2026-02-03", createdBy: "Siva K." },
  { id: "SHP-COL-003", name: "Colombo Fresh Market", businessId: "b2", business: "Hela Fresh (Pvt) Ltd", manager: "Anushka Rajapaksha", phone: "071 345 6789", otherPhones: ["011 258 9900", "077 900 1122"], email: "col05@helafresh.lk", address: "88 Havelock Road", postalCode: "00500", city: "Colombo", openingTime: "07:30", closingTime: "22:00", workingDays: EVERY_DAY, openingDate: "2020-11-20", status: "Active", notes: "Fresh produce delivery arrives at 6:30 AM.",
    delivery: {
      customerDelivery: true,
      platforms: [{ platform: "Uber Eats", storeId: "UE-48213" }, { platform: "Deliveroo", storeId: "https://deliveroo.co.uk/menu/colombo-fresh-market" }, { platform: "Own delivery" }],
      supplierDays: ["Mon", "Wed", "Fri"],
      receiveFrom: "06:00",
      receiveTo: "10:00",
      receivingContact: "Anushka Rajapaksha",
      receivingPhone: "071 345 6789",
      instructions: "Use the rear entrance on Havelock Lane.",
    },
    waste: { method: "External", provider: "CleanCity Colombo", frequency: "Daily", storageLocation: "Cold waste room next to the loading bay" },
    documents: [{ name: "Business registration.pdf", type: "Business registration" }, { name: "Lease agreement 2023.pdf", type: "Lease agreement" }, { name: "Insurance policy 2026.pdf", type: "Insurance policy" }],
    supplierIds: ["SUP-001", "SUP-002", "SUP-003", "SUP-007"],
    createdAt: "2026-02-18", createdBy: "Siva K." },
  { id: "SHP-NUG-004", name: "Nugegoda Fresh Market", businessId: "b2", business: "Hela Fresh (Pvt) Ltd", manager: "Tharindu Silva", phone: "071 456 7890", email: "nugegoda@helafresh.lk", address: "150 High Level Road", postalCode: "10250", city: "Nugegoda", openingTime: "07:30", closingTime: "22:00", workingDays: EVERY_DAY, openingDate: "2023-04-10", status: "Active",
    delivery: {
      customerDelivery: true,
      platforms: [{ platform: "Deliveroo", storeId: "DR-55120" }, { platform: "Other", otherName: "PickMe Food", storeId: "PM-2231" }],
      supplierDays: ["Mon", "Wed", "Sat"],
      receiveFrom: "06:00",
      receiveTo: "09:30",
      receivingContact: "Tharindu Silva",
      receivingPhone: "071 456 7890",
    },
    waste: { method: "External", provider: "CleanCity Colombo", frequency: "Twice a week", storageLocation: "Bins in the side alley" },
    documents: [{ name: "Trade licence 2026.pdf", type: "Trade licence" }],
    supplierIds: ["SUP-002", "SUP-003"],
    createdAt: "2026-03-02", createdBy: "Siva K." },
  { id: "SHP-KUR-005", name: "Kurunegala Home Centre", businessId: "b3", business: "Nuwan Home Stores", manager: "Sachini Mendis", phone: "076 567 8901", otherPhones: ["037 222 4455"], email: "kurunegala@nuwanhome.lk", address: "21 Colombo Road", postalCode: "60000", city: "Kurunegala", openingTime: "09:00", closingTime: "19:00", workingDays: MON_SAT, openingDate: "2023-01-05", status: "Active",
    delivery: {
      customerDelivery: true,
      platforms: [{ platform: "Own delivery" }],
      supplierDays: ["Wed"],
      receiveFrom: "09:00",
      receiveTo: "12:00",
      receivingContact: "Sachini Mendis",
      receivingPhone: "076 567 8901",
      instructions: "Large items: call ahead so the loading gate is opened.",
    },
    waste: { method: "Internal", storageLocation: "Packaging store at the back", notes: "Packaging is sorted and sold to a local recycler." },
    documents: [{ name: "Business registration.pdf", type: "Business registration" }, { name: "Utility bill Nov 2026.pdf", type: "Utility bill" }],
    supplierIds: ["SUP-005", "SUP-007"],
    createdAt: "2026-03-21", createdBy: "Siva K." },
  { id: "SHP-NEG-006", name: "Negombo Mobile Zone", businessId: "b4", business: "Digi Mobile (Pvt) Ltd", manager: "Dilan Senanayake", phone: "075 789 0123", email: "negombo@digimobile.lk", address: "5 Main Street", postalCode: "11500", city: "Negombo", openingTime: "09:30", closingTime: "20:30", workingDays: MON_SAT, openingDate: "2023-08-12", status: "Inactive", notes: "Closed for renovation until further notice.",
    delivery: {
      customerDelivery: false,
      platforms: [],
      supplierDays: ["Tue"],
      receiveFrom: "10:00",
      receiveTo: "13:00",
      receivingContact: "Dilan Senanayake",
      receivingPhone: "075 789 0123",
    },
    waste: { method: "Internal", storageLocation: "E-waste box in the back office", notes: "Old phones and batteries go to the Digi Mobile head office for recycling." },
    documents: [{ name: "Lease agreement 2023.pdf", type: "Lease agreement" }, { name: "Shop front photo.jpg", type: "Shop photo" }],
    supplierIds: ["SUP-006"],
    createdAt: "2026-05-05", createdBy: "Siva K." },
];

export const PAGE_SIZE = 8;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * Sample bills. None yet: bills are added with New sale. The day's sales totals are in the
 * daily reports (lib/mock/reports.ts), one per shop per day.
 */
export const SAMPLE_SALES: SalesRecord[] = [];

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

/** Next sales record ID: shop code + one running number shared by all shops, e.g. "SR-KAN-10483". */
export function nextRecordId(records: SalesRecord[], shopId: string): string {
  const max = records.reduce((m, r) => Math.max(m, parseInt(r.id.match(/(\d+)$/)?.[1] ?? "", 10) || 0), 10000);
  return `SR-${shopCode(shopId)}-${max + 1}`;
}

/* ------------------------------------------------------------------ */
/* Suppliers                                                           */
/* ------------------------------------------------------------------ */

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
  { id: "PO-1001", supplierId: "SUP-001", date: "2026-09-05", dueDate: "2026-10-05", shop: "Kandy City Mart", items: 42, total: 385000, paid: 385000, status: "Paid" },
  { id: "PO-1014", supplierId: "SUP-001", date: "2026-10-02", dueDate: "2026-11-01", shop: "Colombo Fresh Market", items: 36, total: 298500, paid: 150000, status: "Overdue" },
  { id: "PO-1027", supplierId: "SUP-001", date: "2026-11-03", dueDate: "2026-12-03", shop: "Galle Fort Mart", items: 51, total: 412750, paid: 0, status: "Pending" },
  { id: "PO-1019", supplierId: "SUP-002", date: "2026-10-20", dueDate: "2026-10-20", shop: "Colombo Fresh Market", items: 18, total: 86400, paid: 86400, status: "Paid" },
  { id: "PO-1031", supplierId: "SUP-002", date: "2026-11-12", dueDate: "2026-11-12", shop: "Nugegoda Fresh Market", items: 22, total: 94250, paid: 94250, status: "Paid" },
  { id: "PO-1022", supplierId: "SUP-003", date: "2026-10-25", dueDate: "2026-11-08", shop: "Kandy City Mart", items: 12, total: 540000, paid: 300000, status: "Overdue" },
    // Ordered but not delivered yet: "Mark as received" adds the 520 bottles to stock
  { id: "PO-1025", supplierId: "SUP-004", date: "2026-11-01", dueDate: "2026-12-01", shop: "Galle Fort Mart", shopId: "SHP-GAL-002", items: 520, total: 176800, paid: 0, status: "Pending", received: false, lines: [{ productId: "PRD-0003", name: "Elephant House Ginger Beer 1.5L", quantity: 520, unitCost: 340 }] },
  { id: "PO-1009", supplierId: "SUP-005", date: "2026-09-18", dueDate: "2026-11-02", shop: "Kurunegala Home Centre", items: 64, total: 623400, paid: 623400, status: "Paid" },
  { id: "PO-1029", supplierId: "SUP-006", date: "2026-11-08", dueDate: "2026-11-08", shop: "Negombo Mobile Zone", items: 15, total: 1250000, paid: 1250000, status: "Paid" },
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
  { id: "EXP-0001", businessId: "b1", shopId: "SHP-KAN-001", date: "2026-10-01", category: "Rent", description: "October shop rent", amount: 185000, paymentMethod: "Bank transfer", paidTo: "K. Wijesinghe (landlord)", invoiceNumber: "RENT-OCT-26", attachments: [receipt("Rent receipt Oct.pdf")], submittedBy: "Nimal P.", submittedAt: "2026-10-01T10:15:00+05:30" },
  { id: "EXP-0002", businessId: "b1", shopId: "SHP-GAL-002", date: "2026-10-03", category: "Electricity", description: "CEB bill – September usage", amount: 42350, paymentMethod: "Card", paidTo: "Ceylon Electricity Board", invoiceNumber: "CEB-77120345", attachments: [receipt("CEB bill Sep.jpg", 310)], submittedBy: "Kasun D.", submittedAt: "2026-10-03T16:40:00+05:30" },
  { id: "EXP-0003", businessId: "b2", shopId: "SHP-COL-003", date: "2026-10-05", category: "Staff Wages", description: "Part-time cashier wages, week 1", amount: 36000, paymentMethod: "Cash", paidTo: "Part-time staff (3)", attachments: [receipt("Wage sheet week 1.xlsx", 45)], submittedBy: "Anushka R.", submittedAt: "2026-10-05T19:05:00+05:30" },
  { id: "EXP-0004", businessId: "b2", shopId: "SHP-NUG-004", date: "2026-10-09", category: "Shop Maintenance", description: "Freezer compressor repair", amount: 27500, paymentMethod: "Cash", paidTo: "Cool Tech Repairs", invoiceNumber: "CT-2291", attachments: [receipt("Repair invoice.pdf"), { name: "Freezer photo.jpg", sizeKb: 1800, kind: "Document" }], submittedBy: "Tharindu S.", submittedAt: "2026-10-09T13:20:00+05:30" },
  { id: "EXP-0006", businessId: "b4", shopId: "SHP-NEG-006", date: "2026-10-15", category: "Internet", description: "Fibre connection – October", amount: 6990, paymentMethod: "Card", paidTo: "SLT-Mobitel", invoiceNumber: "SLT-552190", attachments: [receipt("SLT bill Oct.pdf", 120)], submittedBy: "Dilan S.", submittedAt: "2026-10-15T11:00:00+05:30" },
  { id: "EXP-0007", businessId: "b1", shopId: "SHP-KAN-001", date: "2026-10-20", category: "Fuel", description: "Delivery van diesel", amount: 15800, paymentMethod: "Cash", paidTo: "Lanka IOC – Peradeniya", attachments: [receipt("Fuel bill.jpg", 380)], submittedBy: "Nimal P.", submittedAt: "2026-10-20T08:45:00+05:30" },
  { id: "EXP-0008", businessId: "b1", shopId: "SHP-KAN-001", date: "2026-11-01", category: "Rent", description: "November shop rent", amount: 185000, paymentMethod: "Bank transfer", paidTo: "K. Wijesinghe (landlord)", invoiceNumber: "RENT-NOV-26", attachments: [receipt("Rent receipt Nov.pdf")], submittedBy: "Nimal P.", submittedAt: "2026-11-01T10:05:00+05:30" },
  { id: "EXP-0009", businessId: "b2", shopId: "SHP-COL-003", date: "2026-11-04", category: "Water", description: "Water board bill – October", amount: 4820, paymentMethod: "Cash", paidTo: "NWSDB", invoiceNumber: "WB-1029381", attachments: [receipt("Water bill.jpg", 290)], submittedBy: "Anushka R.", submittedAt: "2026-11-04T17:10:00+05:30" },
  { id: "EXP-0010", businessId: "b3", shopId: "SHP-KUR-005", date: "2026-11-06", category: "Equipment", description: "New barcode scanner for till 2", amount: 24900, paymentMethod: "Card", paidTo: "Tech World Kurunegala", invoiceNumber: "TW-88412", attachments: [receipt("Scanner invoice.pdf"), { name: "Warranty card.pdf", sizeKb: 95, kind: "Document" }], submittedBy: "Sachini M.", submittedAt: "2026-11-06T14:25:00+05:30" },
  { id: "EXP-0011", businessId: "b1", shopId: "SHP-GAL-002", date: "2026-11-10", category: "Shop Maintenance", description: "Repaint shop front", amount: 68000, paymentMethod: "Bank transfer", paidTo: "Galle Paint Works", invoiceNumber: "GPW-0417", attachments: [receipt("Painting quote.pdf")], submittedBy: "Kasun D.", submittedAt: "2026-11-10T12:00:00+05:30" },
  { id: "EXP-0012", businessId: "b4", shopId: "SHP-NEG-006", date: "2026-11-12", category: "Office Expenses", description: "Receipt printer paper rolls (50)", amount: 7250, paymentMethod: "Cash", paidTo: "Stationery Hub Negombo", attachments: [receipt("Stationery bill.jpg", 210)], submittedBy: "Dilan S.", submittedAt: "2026-11-12T16:35:00+05:30" },
  { id: "EXP-0013", businessId: "b2", shopId: "SHP-NUG-004", date: "2026-11-14", category: "Security", description: "Night security – first half of November", amount: 32000, paymentMethod: "Bank transfer", paidTo: "SafeGuard Services", invoiceNumber: "SG-NOV-1", attachments: [receipt("Security invoice.pdf")], submittedBy: "Tharindu S.", submittedAt: "2026-11-14T09:30:00+05:30", notes: "Contract renews in December." },
  { id: "EXP-0014", businessId: "b1", shopId: "SHP-KAN-001", date: "2026-11-15", category: "Electricity", description: "CEB bill – October usage", amount: 51870, paymentMethod: "Card", paidTo: "Ceylon Electricity Board", invoiceNumber: "CEB-77120399", attachments: [receipt("CEB bill Oct.jpg", 300)], submittedBy: "Nimal P.", submittedAt: "2026-11-15T15:50:00+05:30" },
];


/* ------------------------------------------------------------------ */
/* Staff attendance                                                    */
/* ------------------------------------------------------------------ */

export const mockEmployees: Employee[] = [
  { id: "EMP-001", name: "Nimal Perera", shareCode: "SC-1001", role: "Branch Manager", businessId: "b1", shopId: "SHP-KAN-001", hourlyRate: 750, shiftStart: "08:00", shiftEnd: "17:00", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-002", name: "Kamala Silva", shareCode: "SC-1002", role: "Cashier", businessId: "b1", shopId: "SHP-KAN-001", hourlyRate: 450, shiftStart: "08:00", shiftEnd: "17:00", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-003", name: "Kasun Dias", shareCode: "SC-1003", role: "Branch Manager", businessId: "b1", shopId: "SHP-GAL-002", hourlyRate: 750, shiftStart: "08:30", shiftEnd: "17:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-004", name: "Ishara Fernando", shareCode: "SC-1004", role: "Cashier", businessId: "b1", shopId: "SHP-GAL-002", hourlyRate: 450, shiftStart: "12:00", shiftEnd: "21:00", workDays: [0, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-005", name: "Anushka Rajapaksha", shareCode: "SC-1005", role: "Branch Manager", businessId: "b2", shopId: "SHP-COL-003", hourlyRate: 750, shiftStart: "07:30", shiftEnd: "16:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-006", name: "Mohamed Rizwan", shareCode: "SC-1006", role: "Stock Keeper", businessId: "b2", shopId: "SHP-COL-003", hourlyRate: 500, shiftStart: "07:30", shiftEnd: "16:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-007", name: "Tharindu Silva", shareCode: "SC-1007", role: "Branch Manager", businessId: "b2", shopId: "SHP-NUG-004", hourlyRate: 700, shiftStart: "07:30", shiftEnd: "16:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-008", name: "Sachini Mendis", shareCode: "SC-1008", role: "Branch Manager", businessId: "b3", shopId: "SHP-KUR-005", hourlyRate: 700, shiftStart: "09:00", shiftEnd: "18:00", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-009", name: "Dilan Senanayake", shareCode: "SC-1009", role: "Branch Manager", businessId: "b4", shopId: "SHP-NEG-006", hourlyRate: 700, shiftStart: "09:30", shiftEnd: "18:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
  { id: "EMP-010", name: "Pradeep Kumara", shareCode: "SC-1010", role: "Sales Assistant", businessId: "b4", shopId: "SHP-NEG-006", hourlyRate: 420, shiftStart: "09:30", shiftEnd: "18:30", workDays: [1, 2, 3, 4, 5, 6], status: "Active" },
];

export const mockHolidays: HolidayRecord[] = [
  { id: "HOL-001", employeeId: "EMP-002", businessId: "b1", shopId: "SHP-KAN-001", type: "Annual leave", startDate: "2026-10-20", endDate: "2026-10-22", reason: "Family function in Matara", status: "Approved" },
  { id: "HOL-002", employeeId: "EMP-006", businessId: "b2", shopId: "SHP-COL-003", type: "Sick leave", startDate: "2026-11-03", endDate: "2026-11-04", reason: "Fever", notes: "Medical certificate received.", status: "Approved" },
  { id: "HOL-003", employeeId: "EMP-008", businessId: "b3", shopId: "SHP-KUR-005", type: "Sick leave", startDate: "2026-10-14", endDate: "2026-10-14", reason: "Not feeling well", notes: "No medical certificate given.", status: "Rejected" },
  { id: "HOL-004", employeeId: "EMP-010", businessId: "b4", shopId: "SHP-NEG-006", type: "Casual leave", startDate: "2026-11-20", endDate: "2026-11-20", reason: "Personal work at the bank", status: "Pending" },
  { id: "HOL-005", employeeId: "EMP-004", businessId: "b1", shopId: "SHP-GAL-002", type: "Annual leave", startDate: "2026-11-24", endDate: "2026-11-28", reason: "Trip to Jaffna with family", status: "Pending" },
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
  "SHP-KAN-001": "Nimal Perera",
  "SHP-GAL-002": "Kasun Dias",
  "SHP-COL-003": "Anushka Rajapaksha",
  "SHP-NUG-004": "Tharindu Silva",
  "SHP-KUR-005": "Sachini Mendis",
  "SHP-NEG-006": "Dilan Senanayake",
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