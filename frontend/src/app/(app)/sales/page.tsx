import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { SalesHistoryTable } from "@/components/sales/SalesHistoryTable";
import { getSalesRecords } from "@/lib/sales-data";

export const metadata: Metadata = { title: "Sales history" };

export default function SalesHistoryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Sales Management"
        title="Sales history"
        actions={<Button href="/sales/new">Add daily sales</Button>}
      />
      <Suspense fallback={<p className="m-0 text-sm text-muted">Loading sales records…</p>}>
        <SalesRecords />
      </Suspense>
    </>
  );
}

async function SalesRecords() {
  const records = await getSalesRecords();
  return <SalesHistoryTable initialRecords={records} />;
}
