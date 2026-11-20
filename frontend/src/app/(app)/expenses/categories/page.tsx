import type { Metadata } from "next";
import { getExpenseCategories, getExpenses } from "@/lib/expenses/data";
import { ExpenseTabs } from "@/components/expenses/ExpenseTabs";
import { CategoryManager, type CategoryUsage } from "@/components/expenses/CategoryManager";

export const metadata: Metadata = { title: "Expense categories" };

export default async function ExpenseCategoriesPage() {
  const [categories, expenses] = await Promise.all([getExpenseCategories(), getExpenses()]);

  // How many expenses use each category, and how much was spent (rejected ones not counted)
  const usage: Record<string, CategoryUsage> = {};
  for (const e of expenses) {
    const u = (usage[e.category] ??= { count: 0, total: 0 });
    u.count += 1;
    if (e.status !== "Rejected") u.total += e.amount;
  }

  return (
    <>
      <ExpenseTabs />
      <CategoryManager initialCategories={categories} usage={usage} />
    </>
  );
}