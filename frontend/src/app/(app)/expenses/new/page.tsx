import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getExpenseCategories } from "@/lib/expenses";
import { ExpenseForm } from "../ExpenseForm";
import { ExpenseTabs } from "../ExpenseTabs";

export const metadata: Metadata = { title: "Add expense" };

export default async function NewExpensePage() {
  const categories = await getExpenseCategories();

  return (
    <>
      <PageHeader eyebrow="Expense Management" title="Add expense" />
      <ExpenseTabs />
      <ExpenseForm categories={categories} />
    </>
  );
}