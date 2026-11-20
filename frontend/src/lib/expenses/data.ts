/**
 * Expense reads for server pages. Mock data today; swap each body for a Django API call later.
 */
import { mockBusinesses, mockExpenseCategories, mockExpenses, mockShops } from "@/lib/mock/data";
import type { ExpenseCategory, ExpenseRecord } from "@/types/expenses";
import type { ExpenseRow } from "@/lib/expenses";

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
