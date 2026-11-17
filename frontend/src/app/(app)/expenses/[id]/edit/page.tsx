import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, PageSkeleton } from "@/components";
import { getExpense, getExpenseCategories } from "@/lib/expenses";
import { ExpenseForm } from "../../ExpenseForm";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Edit ${id}` };
}

export default function EditExpensePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading expense" />}>
      <EditExpense params={params} />
    </Suspense>
  );
}

async function EditExpense({ params }: Props) {
  const { id } = await params;
  const [expense, categories] = await Promise.all([getExpense(id), getExpenseCategories()]);
  if (!expense) notFound();

  return (
    <>
      <PageHeader title={`Edit ${expense.id}`} back={{ href: "/expenses", label: "Back to expenses" }} />
      <ExpenseForm expense={expense} categories={categories} />
    </>
  );
}