/**
 * Types, lists and helpers for the Suppliers module. Safe to use in client components.
 * Reading data: @/lib/suppliers/data (server). Changing data: @/lib/suppliers/actions (server actions).
 */
import type { PaymentMethod, PurchaseLine, PurchaseStatus, SupplierDocument, SupplierPayment, SupplierProduct, SupplierPurchase, SupplierRecord } from "@/types/suppliers";
import { addDays } from "@/lib/utils/dates";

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
// --- Supplier added from the shop form ---------------------------------------

/**
 * A new supplier typed into the shop form (Shop Management › Add / Edit shop).
 * Same fields as the Add supplier page, without the tax number.
 */
export interface NewSupplierInput {
  name: string;
  company: string;
  category: string;
  status: SupplierRecord["status"];
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  paymentTerms: string;
  notes: string;
}

export const emptySupplier = (): NewSupplierInput => ({
  name: "",
  company: "",
  category: "",
  status: "Active",
  contactPerson: "",
  phone: "",
  email: "",
  city: "",
  address: "",
  bankName: "",
  bankAccountName: "",
  bankAccountNumber: "",
  paymentTerms: "",
  notes: "",
});

/**
 * Problems with a new supplier, keyed by field (empty = fine). Same rules as the Add supplier page.
 * existingCompanies: company names already in use (lower case), to stop duplicates.
 */
export function newSupplierErrors(s: NewSupplierInput, existingCompanies: string[] = []): Partial<Record<keyof NewSupplierInput, string>> {
  const errors: Partial<Record<keyof NewSupplierInput, string>> = {};
  const phone = s.phone.replace(/[\s-]/g, "");
  const account = s.bankAccountNumber.replace(/[\s-]/g, "");
  const company = s.company.trim().toLowerCase();

  if (!s.name.trim()) errors.name = "Enter the supplier name.";
  if (!company) errors.company = "Enter the registered company name.";
  else if (existingCompanies.includes(company)) errors.company = "A supplier with this company name already exists.";
  if (!SUPPLIER_CATEGORIES.includes(s.category)) errors.category = "Select a supplier category.";
  if (!s.contactPerson.trim()) errors.contactPerson = "Enter the contact person's name.";
  if (!/^0\d{9}$/.test(phone)) errors.phone = "Enter 10 digits starting with 0, e.g. 077 123 4567.";
  if (s.email.trim() && !/^\S+@\S+\.\S+$/.test(s.email.trim())) errors.email = "Enter a valid email address.";
  if (!s.city.trim()) errors.city = "Enter the city.";
  if (!PAYMENT_TERMS.includes(s.paymentTerms)) errors.paymentTerms = "Select the payment terms agreed with this supplier.";
  // Bank details are optional, but if some are filled they must make sense together
  if (account && !/^\d{6,18}$/.test(account)) errors.bankAccountNumber = "Account number should be 6–18 digits.";
  if (account && !s.bankName.trim()) errors.bankName = "Enter the bank name for this account.";
  if (!account && s.bankName.trim()) errors.bankAccountNumber = "Enter the account number, or clear the bank name.";
  return errors;
}
