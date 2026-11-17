import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StockNav } from "@/components/stock/StockNav";
import { StockAlerts } from "@/components/stock/StockAlerts";
import { MovementTable } from "@/components/stock/MovementTable";
import { getMovements, getProducts } from "@/lib/stock-data";
import { getScope } from "@/lib/scope-server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Stock movement history" };

export default function StockMovementsPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <StockMovementsPageContent />
    </Suspense>
  );
}

async function StockMovementsPageContent() {
  const [allProducts, allMovements, s] = await Promise.all([getProducts(), getMovements(), getScope()]);
  const [products, movements] = [scopeByShop(allProducts, s, mockShops), scopeByShop(allMovements, s, mockShops)];
  // Replace with fetches to /api/businesses/ and /api/shops/
  const scope = await getScope();
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];

  return (
    <>
      <PageHeader eyebrow="Stock Management" title="Stock movement history" />
      <StockNav />
      <StockAlerts products={products} businesses={businesses} shops={shops} />
      <MovementTable movements={movements} products={products} businesses={businesses} shops={shops} />
    </>
  );
}