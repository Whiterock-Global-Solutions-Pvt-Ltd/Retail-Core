/**
 * Expense Management rules and helpers (safe in the browser).
 * Reading data: @/lib/expenses/data (server).
 */
import type { ExpenseAttachment, ExpenseCategory, ExpensePaymentMethod, ExpenseRecord, ExpenseStatus } from "@/types/expenses";

export type { ExpenseAttachment, ExpenseCategory, ExpensePaymentMethod, ExpenseRecord, ExpenseStatus };

export const EXPENSE_PAYMENT_METHODS: ExpensePaymentMethod[] = ["Cash", "Card", "Bank transfer", "Other"];
export const EXPENSE_STATUSES: ExpenseStatus[] = ["Pending", "Approved", "Rejected"];

/** An expense plus the business and shop names, ready for the list table. */
export interface ExpenseRow extends ExpenseRecord {
  business: string;
  shop: string;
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