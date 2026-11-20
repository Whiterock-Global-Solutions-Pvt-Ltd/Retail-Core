import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button, PageHeader } from "@/components";
import { getExpenseCategories, getExpenses } from "@/lib/expenses/data";
import { ExpenseList } from "../../../components/expenses/ExpenseList";
import { ExpenseTabs } from "../../../components/expenses/ExpenseTabs";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const [expenses, categories] = await Promise.all([getExpenses(), getExpenseCategories()]);

  return (
    <>
      <ExpenseTabs
        actions={
          <Button href="/expenses/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            Add expense
          </Button>
        }
      />
      <ExpenseList rows={expenses} categories={categories.map((c) => c.name)} />
    </>
  );
}