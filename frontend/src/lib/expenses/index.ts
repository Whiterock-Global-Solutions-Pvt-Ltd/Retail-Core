/**
 * Data access and helpers for Expense Management.
 * Mock data lives in @/lib/mock-data. Swap the get…() functions for API calls later.
 */
import {
  mockBusinesses,
  mockExpenseCategories,
  mockExpenses,
  mockShops,
  type ExpenseAttachment,
  type ExpenseCategory,
  type ExpensePaymentMethod,
  type ExpenseRecord,
  type ExpenseStatus,
} from "@/lib/mock-data";

export type { ExpenseAttachment, ExpenseCategory, ExpensePaymentMethod, ExpenseRecord, ExpenseStatus };

export const EXPENSE_PAYMENT_METHODS: ExpensePaymentMethod[] = ["Cash", "Card", "Bank transfer", "Other"];
export const EXPENSE_STATUSES: ExpenseStatus[] = ["Pending", "Approved", "Rejected"];

/** An expense plus the business and shop names, ready for the list table. */
export interface ExpenseRow extends ExpenseRecord {
  business: string;
  shop: string;
}

function toRow(e: ExpenseRecord): ExpenseRow {
  return {
    ...e,
    business: mockBusinesses.find((b) => b.id === e.businessId)?.name ?? "—",
    shop: mockShops.find((s) => s.id === e.shopId)?.name ?? "—",
  };
}

// TODO: GET /api/expenses/  (the API should send business and shop names too)
export async function getExpenses(): Promise<ExpenseRow[]> {
  return mockExpenses.map(toRow).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

// TODO: GET /api/expenses/{id}/
export async function getExpense(id: string): Promise<ExpenseRow | null> {
  const e = mockExpenses.find((x) => x.id === id);
  return e ? toRow(e) : null;
}

// TODO: GET /api/expense-categories/
export async function getExpenseCategories(): Promise<ExpenseCategory[]> {
  return mockExpenseCategories;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-04" → "2026-11" */
export function monthKey(date: string): string {
  return date.slice(0, 7);
}

/** "2026-11" → "Nov 2026" */
export function monthLabel(key: string): string {
  const [y, m] = key.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Today as "yyyy-mm-dd" in the user's own time zone (call in the browser only). */
export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}