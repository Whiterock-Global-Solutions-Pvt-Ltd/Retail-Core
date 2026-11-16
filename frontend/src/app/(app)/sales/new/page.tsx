import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { DailySalesForm } from "@/components/sales/DailySalesForm";
import { getSalesRecords } from "@/lib/sales-data";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Add daily sales" };

const steps = ["Enter sales", "System validates", "Submit", "Manager approval"];

export default function AddDailySalesPage() {
  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href="/sales" className="text-[13px] font-medium text-brand no-underline hover:underline">
          ← Back to sales history
        </Link>
        <h1 className="m-0 text-[28px] font-bold">Add daily sales</h1>
      </header>

      <ol aria-label="Sales workflow" className="m-0 flex list-none flex-wrap gap-2 p-0">
        {steps.map((step, i) => (
          <li
            key={step}
            aria-current={i === 0 ? "step" : undefined}
            className={
              i === 0
                ? "flex items-center gap-2 rounded-full bg-brand px-3.5 py-2 text-[13px] font-semibold text-white"
                : "flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-[13px] font-medium text-muted"
            }
          >
            <span>{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>

      <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
        <NewSalesForm />
      </Suspense>
    </>
  );
}

async function NewSalesForm() {
  const existing = await getSalesRecords();
  // TODO: replace with fetches to /api/businesses/, /api/shops/, /api/me/
  return (
    <DailySalesForm
      businesses={mockBusinesses}
      shops={mockShops}
      existingRecords={existing}
      currentUser={mockUser.fullName}
    />
  );
}
