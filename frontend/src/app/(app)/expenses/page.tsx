import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button, PageHeader } from "@/components";
import { getExpenseCategories, getExpenses } from "@/lib/expenses/data";
import { ExpenseList } from "../../../components/expenses/ExpenseList";
import { ExpenseTabs } from "../../../components/expenses/ExpenseTabs";

import { Can } from "@/components/providers/AppProvider";
export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const [expenses, categories] = await Promise.all([getExpenses(), getExpenseCategories()]);

  return (
    <>
      <ExpenseTabs
        actions={
          <Can area="expenses.list" action="add">
            <Button href="/expenses/new" icon={<Plus className="size-4" aria-hidden="true" />}>
              Add expense
            </Button>
          </Can>
        }
      />
      <ExpenseList rows={expenses} categories={categories.map((c) => c.name)} />
    </>
  );
}