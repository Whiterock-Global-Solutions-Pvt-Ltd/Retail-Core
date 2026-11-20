/** Shared types used across RetailCore modules. */
export type StockStatus = "In stock" | "Low stock" | "Reorder level" | "Out of stock";
export type MovementType = "Purchase" | "Sale" | "Return" | "Adjustment" | "Transfer";
export type AdjustmentType = "Stock In" | "Stock Out" | "Correction";
export type BarcodeFormat = "Code 128" | "EAN-13" | "UPC-A";
export type BarcodeSource = "Generated" | "Existing";
export type PaymentMethod = "cash" | "card" | "other";

/**
 * A payment method the cashier can pick on a bill (Cash, Card, Bank transfer, QR pay…).
 * Each one counts under one of the three totals (cash / card / other), so reports,
 * the dashboard and the daily cash count keep working when methods are added or removed.
 */
export interface SalePaymentMethod {
  id: string;
  name: string;
  /** Which total the money goes into */
  group: PaymentMethod;
  /** Built-in methods can't be removed (Cash is needed for the daily cash count) */
  builtIn?: boolean;
}

export type RoleName =
  | "Super Admin"
  | "General Manager"
  | "Branch Manager"
  | "Accountant"
  | "Stock Manager"
  | "HR Manager"
  | "Employee";

/** Permission keys — keep in sync with the Django backend. The backend is the source of truth. */
export type Permission =
  | "view_dashboard"
  | "manage_shops"
  | "manage_sales"
  | "manage_stock"
  | "manage_expenses"
  | "view_reports"
  | "manage_staff"
  | "manage_attendance"
  | "manage_suppliers"
  | "manage_promotions"
  | "approve_expenses"
  | "review_sales"
  | "approve_attendance"
  | "review_daily_reports"
  | "manage_users"
  | "manage_roles"
  | "view_audit_logs"
  | "manage_settings";

export interface CurrentUser {
  id: string;
  fullName: string;
  role: RoleName;
  /** "*" means every permission (Super Admin). */
  permissions: Permission[] | "*";
}

export interface Business {
  id: string;
  name: string;
}

export interface Shop {
  id: string;
  businessId: string;
  name: string;
}

/** Every status value used by badges across the system. */
export type Status =
  | "Active"
  | "Inactive"
  | "Suspended"
  | "Draft"
  | "Saved"
  | "Void"
  | "Not reviewed"
  | "Needs attention"
  | "Pending"
  | "Submitted"
  | "Approved"
  | "Reviewed"
  | "Rejected"
  | "Present"
  | "Late"
  | "Half-day"
  | "Absent"
  | "Holiday"
  | "In stock"
  | "Low stock"
  | "Reorder level"
  | "Out of stock"
  | "Upcoming"
  | "Expired"
  | "Paid"
  | "Partly paid"
  | "Overdue";


/**
 * A payment method the cashier can pick on a bill (Cash, Card, Bank transfer, QR pay…).
 * Each one counts under one of the three totals (cash / card / other), so reports,
 * the dashboard and the daily cash count keep working when methods are added or removed.
 */
export interface SalePaymentMethod {
  id: string;
  name: string;
  /** Which total the money goes into */
  group: PaymentMethod;
  /** Built-in methods can't be removed (Cash is needed for the daily cash count) */
  builtIn?: boolean;
}

/** Draft = not finished, doesn't count. Saved = final, counts and moves stock. Void = cancelled, stock returned. */
export type SalesStatus = "Draft" | "Saved" | "Void";
/** A manager's check after saving. It never blocks the sale. */
export type ReviewState = "Not reviewed" | "Reviewed" | "Needs attention";
/** Bill = one customer sale entered item by item. Daily summary = one shop's totals for a day. */
export type SalesKind = "Bill" | "Daily summary";

/** One product on a bill or in a daily summary's "Items sold". */
export interface SaleLine {
  productId: string;
  /** Product name when sold (kept even if the product is renamed later) */
  name: string;
  quantity: number;
  unitPrice: number;
}

/** A note on a sales record: a comment, a review, or an automatic note for an edit or void. */
export interface SalesNote {
  id: string;
  /** ISO date-time */
  at: string;
  byId: string;
  by: string;
  text: string;
  /** Ids of the users mentioned with @ */
  mentions: string[];
  kind: "note" | "review" | "change";
}

export interface SalesRecord {
  id: string;
  /** ISO date, e.g. "2026-11-16" */
  date: string;
  biz: string;
  shop: string;
  cash: number;
  card: number;
  other: number;
  refund: number;
  txns: number;
  by: string;
  status: SalesStatus;
  notes?: string;
    /** Bills only: the payment method's name when sold, or "Split". Kept even if the method is removed later. */
  method?: string;
  /** Missing = "Daily summary" (older records) */
  kind?: SalesKind;
  /** Products sold. Stock is deducted for these when the record is saved. */
  lines?: SaleLine[];
  /** ISO date-time the record was first saved (not draft) */
  savedAt?: string;
  /** Missing = "Not reviewed" */
  review?: ReviewState;
  reviewedBy?: string;
  reviewedAt?: string;
  /** Notes, reviews and changes, oldest first */
  thread?: SalesNote[];
  voidReason?: string;
}

/** Payload sent from the sales forms. */
export interface DailySalesInput {
  shopId: string;
  date: string;
  cash: number;
  card: number;
  other: number;
  refund: number;
  txns: number;
  notes: string;
  document?: File | null;
  /** true = Save (final, moves stock), false = Save as draft */
  submit: boolean;
  kind?: SalesKind;
  lines?: { productId: string; quantity: number; unitPrice: number }[];
  /** Bills only: the payment method's name, or "Split" */
  method?: string;

}

export interface Product {
  id: string;
  /** Product code / SKU, unique */
  code: string;
  name: string;
  category: string;
  unit: string;
  /** The product's primary barcode value */
  barcode?: string;
  description?: string;
  purchasePrice: number;
  sellingPrice: number;
  reorderLevel: number;
  /** Quantity on hand. Only changed through stock adjustments. */
  quantity: number;
  businessId: string;
  shopId: string;
  active: boolean;
  /** ISO date-time */
  createdAt: string;
  createdBy: string;
}

/** Payload sent from the Add / Edit product form. */
export interface ProductInput {
  code: string;
  name: string;
  category: string;
  unit: string;
  barcode: string;
  description: string;
  purchasePrice: number;
  sellingPrice: number;
  reorderLevel: number;
  /** Only used when creating a product */
  initialQuantity: number;
  shopId: string;
  active: boolean;
  image?: File | null;
}

export interface StockAdjustment {
  id: string;
  /** ISO date-time */
  at: string;
  productId: string;
  shopId: string;
  type: AdjustmentType;
  previous: number;
  change: number;
  newQuantity: number;
  reason: string;
  reference?: string;
  notes?: string;
  by: string;
}

export interface AdjustmentInput {
  productId: string;
  type: AdjustmentType;
  /** Stock In / Out: how many to add or remove. Correction: the counted quantity. */
  quantity: number;
  reason: string;
  reference: string;
  notes: string;
}

export interface StockMovement {
  id: string;
  /** ISO date-time */
  at: string;
  productId: string;
  shopId: string;
  type: MovementType;
  previous: number;
  change: number;
  newQuantity: number;
  /** PO number, sales record, adjustment id, transfer no. */
  reference: string;
  by: string;
}

export interface ProductBarcode {
  id: string;
  value: string;
  productId: string;
  format: BarcodeFormat;
  source: BarcodeSource;
  primary: boolean;
  active: boolean;
  createdAt: string;
}

export interface BarcodeInput {
  productId: string;
  value: string;
  format: BarcodeFormat;
  source: BarcodeSource;
  makePrimary: boolean;
}


export type DiscountType = "Percentage" | "Fixed Amount" | "Special Price";

/** What is saved. "Active" promotions show as Upcoming / Active / Expired depending on the dates. */
export type PromotionSavedStatus = "Draft" | "Active" | "Inactive";

/** What the screens show. */
export type PromotionStatus = "Draft" | "Upcoming" | "Active" | "Expired" | "Inactive";

export interface PromotionStats {
  /** Times the promotion was applied at the till */
  uses: number;
  /** Total discount given, LKR */
  discountGiven: number;
  /** Sales value of the bills that used it, LKR */
  revenue: number;
}

export interface Promotion {
  id: string;
  /** Code the cashier enters or scans, unique, e.g. BEV10 */
  code: string;
  name: string;
  description?: string;
  type: DiscountType;
  /** Percentage: 10 = 10%. Fixed Amount: LKR off. Special Price: the new price in LKR. */
  value: number;
  /** Minimum bill amount in LKR, if any */
  minSpend?: number;
  /** Maximum number of uses; undefined = unlimited */
  usageLimit?: number;
  /** Specific products. Empty with no categories = every product. */
  productIds: string[];
  categories: string[];
  allShops: boolean;
  shopIds: string[];
  /** YYYY-MM-DD, inclusive */
  startDate: string;
  endDate: string;
  status: PromotionSavedStatus;
  notes?: string;
  documentNames: string[];
  stats: PromotionStats;
  /** ISO date-time */
  createdAt: string;
  createdBy: string;
}

/** Payload sent from the Create / Edit promotion form. */
export interface PromotionInput {
  code: string;
  name: string;
  description: string;
  type: DiscountType;
  value: number;
  minSpend: number | null;
  usageLimit: number | null;
  productIds: string[];
  categories: string[];
  allShops: boolean;
  shopIds: string[];
  startDate: string;
  endDate: string;
  status: PromotionSavedStatus;
  notes: string;
  documents?: File[];
}


export type ReportStatus = "Draft" | "Submitted" | "Reviewed" | "Rejected";

export interface ReportNotes {
  stock: string;
  staff: string;
  customer: string;
  maintenance: string;
  general: string;
}

export interface ReportReview {
  by: string;
  /** ISO date-time */
  at: string;
  decision: "Reviewed" | "Rejected";
  comment: string;
}

export interface DailyReport {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  businessId: string;
  shopId: string;
  preparedBy: string;
  openingCash: number;
  /** Copied from the shop's daily sales record when the report is saved */
  salesRecordId?: string;
  cashSales: number;
  cardSales: number;
  otherSales: number;
  /** Cash paid out of the till for expenses that day */
  expenses: number;
  closingCash: number;
  notes: ReportNotes;
  documentNames: string[];
  status: ReportStatus;
  /** ISO date-time */
  submittedAt?: string;
  /** The latest manager review, if any */
  review?: ReportReview;
  createdAt: string;
}

/** Payload sent from the Submit / Edit daily report form. */
export interface ReportInput {
  date: string;
  shopId: string;
  openingCash: number | null;
  expenses: number | null;
  closingCash: number | null;
  notes: ReportNotes;
  documents?: File[];
  /** true = Submit report, false = Save as draft */
  submit: boolean;
}

export type ReportKey = "daily-sales" | "daily-expenses" | "stock" | "shop-comparison" | "monthly" | "profit";

export type FilterKey = "shop" | "dates" | "month" | "category" | "pay" | "compare";

export type PaymentFilter = "" | "cash" | "card" | "other";

/** Every filter the Reports screen understands. Each report uses only some of them. */
export interface ReportFilters {
  shopId: string;
  /** YYYY-MM-DD, inclusive */
  from: string;
  to: string;
  /** YYYY-MM */
  month: string;
  category: string;
  pay: PaymentFilter;
  compare: boolean;
}

export type CellFormat = "text" | "lkr" | "qty" | "pct" | "growth" | "date" | "signedLkr" | "stockStatus";

export interface ReportColumn {
  key: string;
  label: string;
  format?: CellFormat;
}

export type ReportCell = string | number | null;
export type ReportRow = Record<string, ReportCell> & { _href?: string };

export interface TableReport {
  kind: "table";
  title: string;
  subtitle: string;
  columns: ReportColumn[];
  rows: ReportRow[];
  totals?: ReportRow;
  /** Short sentence under the table, e.g. "Totals: sales LKR 7.42M · …" */
  summary?: string;
  notes: string[];
  empty: string;
}

export interface StatementLine {
  label: string;
  value: number;
  /** minus = shown as a deduction, total = bold sub-total */
  kind?: "minus" | "total";
}

export interface StatementReport {
  kind: "statement";
  title: string;
  subtitle: string;
  lines: StatementLine[];
  notes: string[];
}

export type Report = TableReport | StatementReport;
