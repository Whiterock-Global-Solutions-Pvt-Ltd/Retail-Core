import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StockNav } from "@/components/stock/StockNav";
import { StockAlerts } from "@/components/stock/StockAlerts";
import { MovementTable } from "@/components/stock/MovementTable";
import { getMovements, getProducts } from "@/lib/stock-data";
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
  const [products, movements] = await Promise.all([getProducts(), getMovements()]);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const [businesses, shops] = [mockBusinesses, mockShops];

  return (
    <>
      <PageHeader eyebrow="Stock Management" title="Stock movement history" />
      <StockNav />
      <StockAlerts products={products} businesses={businesses} shops={shops} />
      <MovementTable movements={movements} products={products} businesses={businesses} shops={shops} />
    </>
  );
}