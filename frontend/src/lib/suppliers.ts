/**
 * Data access and helpers for the Suppliers module.
 * Mock data lives in @/lib/mock-data. Swap the get…() functions for API calls later.
 */
import {
  mockSupplierDocuments,
  mockSupplierPayments,
  mockSupplierProducts,
  mockSupplierPurchases,
  mockSupplierRecords,
  type PaymentMethod,
  type PurchaseStatus,
  type SupplierDocument,
  type SupplierPayment,
  type SupplierProduct,
  type SupplierPurchase,
  type SupplierRecord,
} from "@/lib/mock-data";

export type {
  PaymentMethod,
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

/** Everything the supplier profile page shows. */
export interface SupplierProfileData {
  supplier: SupplierRecord;
  products: SupplierProduct[];
  purchases: SupplierPurchase[];
  payments: SupplierPayment[];
  documents: SupplierDocument[];
}

const newestFirst = <T extends { date: string }>(a: T, b: T) => b.date.localeCompare(a.date);

// TODO: GET /api/suppliers/
export async function getSuppliers(): Promise<SupplierRecord[]> {
  return mockSupplierRecords;
}

// TODO: GET /api/suppliers/{id}/
export async function getSupplier(id: string): Promise<SupplierRecord | null> {
  return mockSupplierRecords.find((s) => s.id === id) ?? null;
}

// TODO: GET /api/purchases/
export async function getAllPurchases(): Promise<SupplierPurchase[]> {
  return mockSupplierPurchases;
}

// TODO: GET /api/suppliers/{id}/documents/
export async function getSupplierDocuments(id: string): Promise<SupplierDocument[]> {
  return mockSupplierDocuments.filter((d) => d.supplierId === id);
}

// TODO: one call to GET /api/suppliers/{id}/profile/ (or several calls in parallel)
export async function getSupplierProfile(id: string): Promise<SupplierProfileData | null> {
  const supplier = await getSupplier(id);
  if (!supplier) return null;
  return {
    supplier,
    products: mockSupplierProducts.filter((p) => p.supplierId === id),
    purchases: mockSupplierPurchases.filter((p) => p.supplierId === id).sort(newestFirst),
    payments: mockSupplierPayments.filter((p) => p.supplierId === id).sort(newestFirst),
    documents: await getSupplierDocuments(id),
  };
}

/** Amount still owed on one purchase order. */
export function balanceOf(p: SupplierPurchase): number {
  return Math.max(0, p.total - p.paid);
}

/** Total still owed across purchase orders. */
export function outstandingOf(purchases: SupplierPurchase[]): number {
  return purchases.reduce((sum, p) => sum + balanceOf(p), 0);
}

/** Status of a purchase after a payment brings `paid` to a new value. */
export function statusAfterPayment(p: SupplierPurchase, newPaid: number): PurchaseStatus {
  if (newPaid >= p.total) return "Paid";
  if (p.status === "Overdue") return "Overdue";
  return newPaid > 0 ? "Partly paid" : "Pending";
}

/** "0071234521" → "•••• 4521" so full account numbers aren't shown on screen. */
export function maskAccount(accountNumber: string): string {
  return accountNumber.length <= 4 ? accountNumber : `•••• ${accountNumber.slice(-4)}`;
}

/** 420 → "420 KB", 1240 → "1.2 MB" */
export function formatFileSize(kb: number): string {
  return kb < 1024 ? `${kb} KB` : `${(kb / 1024).toFixed(1)} MB`;
}