import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getExpenseCategories } from "@/lib/expenses/data";
import { ExpenseForm } from "../../../../components/expenses/ExpenseForm";
import { ExpenseTabs } from "../../../../components/expenses/ExpenseTabs";

export const metadata: Metadata = { title: "Add expense" };

export default async function NewExpensePage() {
  const categories = await getExpenseCategories();

  return (
    <>
      <ExpenseForm categories={categories} />
    </>
  );
}