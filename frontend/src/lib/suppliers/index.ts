/**
 * Types, lists and helpers for the Suppliers module. Safe to use in client components.
 * Reading data: @/lib/supplier-data (server). Changing data: @/lib/supplier-actions (server actions).
 */
import type {
  PaymentMethod,
  PurchaseLine,
  PurchaseStatus,
  SupplierDocument,
  SupplierPayment,
  SupplierProduct,
  SupplierPurchase,
  SupplierRecord,
} from "@/lib/mock-data";
import { addDays } from "@/lib/dates";

export type {
  PaymentMethod,
  PurchaseLine,
  PurchaseStatus,
  SupplierDocument,
  SupplierPayment,
  SupplierProduct,
  SupplierPurchase,
  SupplierRecord,
};

export const SUPPLIER_CATEGORIES = [
  "Groceries & FMCG",
  "Fresh produce",
  "Beverages",
  "Household & kitchenware",
  "Electronics & mobile",
  "Packaging",
  "Cleaning supplies",
  "Other",
];

export const PAYMENT_TERMS = [
  "Cash on delivery",
  "Advance payment",
  "Net 7 days",
  "Net 14 days",
  "Net 30 days",
  "Net 45 days",
  "Net 60 days",
];

export const PAYMENT_METHODS: PaymentMethod[] = ["Cash", "Bank transfer", "Cheque"];
export const PURCHASE_STATUSES: PurchaseStatus[] = ["Pending", "Partly paid", "Overdue", "Paid"];

export interface SupplierProfileData {
  supplier: SupplierRecord;
  products: SupplierProduct[];
  purchases: SupplierPurchase[];
  payments: SupplierPayment[];
  documents: SupplierDocument[];
}

/** Amount still owed on one purchase order. */
export function balanceOf(p: SupplierPurchase): number {
  return Math.max(0, p.total - p.paid);
}

/** Total still owed across purchase orders. */
export function outstandingOf(purchases: SupplierPurchase[]): number {
  return purchases.reduce((sum, p) => sum + balanceOf(p), 0);
}

/**
 * Payment status, worked out (never typed in):
 * nothing owed → Paid · past the due date with a balance → Overdue · some paid → Partly paid · else Pending.
 */
export function purchaseStatus(p: SupplierPurchase, today: string): PurchaseStatus {
  if (balanceOf(p) <= 0) return "Paid";
  if (p.dueDate < today) return "Overdue";
  return p.paid > 0 ? "Partly paid" : "Pending";
}

/** Older sample orders have no "received" flag; they were all delivered. */
export const isReceived = (p: SupplierPurchase) => p.received !== false;

/** Due date from the supplier's payment terms: "Net 30 days" → +30 days; cash on delivery / advance → same day. */
export function dueDateFor(paymentTerms: string, orderDate: string): string {
  const net = /Net (\d+) days/i.exec(paymentTerms);
  return net ? addDays(orderDate, Number(net[1])) : orderDate;
}

/** "0071234521" → "•••• 4521" so full account numbers aren't shown on screen. */
export function maskAccount(accountNumber: string): string {
  return accountNumber.length <= 4 ? accountNumber : `•••• ${accountNumber.slice(-4)}`;
}

/** 420 → "420 KB", 1240 → "1.2 MB" */
export function formatFileSize(kb: number): string {
  return kb < 1024 ? `${kb} KB` : `${(kb / 1024).toFixed(1)} MB`;
}