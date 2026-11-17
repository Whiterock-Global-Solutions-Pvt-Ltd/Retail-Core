import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { SalesHistoryTable } from "@/components/sales/SalesHistoryTable";
import { getSalesRecords } from "@/lib/sales-data";
import { getScope } from "@/lib/scope-server";
import { scopeSales } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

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
  const [all, scope] = await Promise.all([getSalesRecords(), getScope()]);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const records = scopeSales(all, scope, mockShops, mockBusinesses);
  // key: start fresh when the scope changes
  return <SalesHistoryTable key={`${scope.businessId}|${scope.shopId}`} initialRecords={records} />;
}
