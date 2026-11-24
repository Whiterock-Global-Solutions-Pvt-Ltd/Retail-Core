import { ListPageSkeleton } from "@/components/ui/Skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AdjustmentsView } from "@/components/stock/AdjustmentsView";
import { AdjustmentList } from "@/components/stock/AdjustmentList";
import { getAdjustments, getProducts } from "@/lib/stock/data";
import { getScope } from "@/lib/scope/server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Stock adjustments" };

type Props = { searchParams: Promise<{ product?: string }> };

export default function StockAdjustmentsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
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
    <AdjustmentsView
      // Re-mount when the ?product= link changes so the drawer opens with that product.
      key={product ?? "none"}
      products={products}
      adjustments={adjustments}
      businesses={businesses}
      shops={shops}
      initialProductId={product}
    >
      <AdjustmentList adjustments={adjustments} products={products} businesses={businesses} shops={shops} />
    </AdjustmentsView>
  );
}