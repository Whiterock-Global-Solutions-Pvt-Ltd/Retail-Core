import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StockNav } from "@/components/stock/StockNav";
import { AdjustmentForm } from "@/components/stock/AdjustmentForm";
import { AdjustmentList } from "@/components/stock/AdjustmentList";
import { getAdjustments, getProducts } from "@/lib/stock-data";
import { getScope } from "@/lib/scope-server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Stock adjustments" };

type Props = { searchParams: Promise<{ product?: string }> };

export default function StockAdjustmentsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <StockAdjustmentsPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function StockAdjustmentsPageContent({ searchParams }: Props) {
  const { product } = await searchParams;
  const [allProducts, allAdjustments, s] = await Promise.all([getProducts(), getAdjustments(), getScope()]);
  const [products, adjustments] = [scopeByShop(allProducts, s, mockShops), scopeByShop(allAdjustments, s, mockShops)];
  // Replace with fetches to /api/businesses/ and /api/shops/
  const scope = await getScope();
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];

  return (
    <>
      <PageHeader eyebrow="Stock Management" title="Stock adjustments" />
      <StockNav />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <AdjustmentList adjustments={adjustments} products={products} businesses={businesses} shops={shops} />
        <AdjustmentForm
          // Re-mount when the ?product= link changes so the form picks it up.
          key={product ?? "none"}
          products={products}
          adjustments={adjustments}
          businesses={businesses}
          shops={shops}
          initialProductId={product}
        />
      </div>
    </>
  );
}