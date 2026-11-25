import { ListPageSkeleton } from "@/components/ui/Skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui/Button";
import { SalesHistoryTable } from "@/components/sales/SalesHistoryTable";
import { NewSaleButton } from "@/components/sales/NewSaleButton";
import { getPaymentMethods, getSalesRecords } from "@/lib/sales/data";
import { getBarcodes, getProducts } from "@/lib/stock/data";
import { getReports } from "@/lib/reports/data";
import { getScope } from "@/lib/scope/server";
import { scopeByShop, scopeSales } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock/data";
import { mockSettings } from "@/lib/mock/settings";

import { Can } from "@/components/providers/AppProvider";
export const metadata: Metadata = { title: "Sales records" };

type Props = { searchParams: Promise<{ review?: string }> };

export default function SalesHistoryPage({ searchParams }: Props) {
  return (
    <>
      <Suspense fallback={<ListPageSkeleton label="Loading sales records" />}>
        <SalesRecords searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SalesRecords({ searchParams }: Props) {
  const [all, scope, { review }, products, barcodes, paymentMethods, reports] = await Promise.all([
    getSalesRecords(),
    getScope(),
    searchParams,
    getProducts(),
    getBarcodes(),
    getPaymentMethods(),
    getReports(),
  ]);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const records = scopeSales(all, scope, mockShops, mockBusinesses);
  // key: start fresh when the scope or the review link changes
  return (
    <SalesHistoryTable
      key={`${scope.businessId}|${scope.shopId}|${review ?? ""}`}
      initialRecords={records}
      initialReview={review}
      pendingReviews={scopeByShop(reports, scope, mockShops).filter((r) => r.status === "Submitted").length}
      actions={
        <>
          <Can area="sales.records" action="add"><NewSaleButton products={products} barcodes={barcodes} shops={mockShops} paymentMethods={paymentMethods} allowNegativeStock={mockSettings.allowNegativeStock} /></Can>
          <Can area="sales.dailyReports" action="add">
            <Button variant="secondary" href="/sales/daily-reports/new">
              Submit daily report
            </Button>
          </Can>
        </>
      }
    />
  );
}