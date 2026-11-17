import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { StockNav } from "@/components/stock/StockNav";
import { ProductTable } from "@/components/stock/ProductTable";
import { getProducts } from "@/lib/stock-data";
import { formatCompactLKR, formatQty, stockStatus } from "@/lib/stock";
import { getScope } from "@/lib/scope-server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <ProductsPageContent />
    </Suspense>
  );
}

async function ProductsPageContent() {
  const products = scopeByShop(await getProducts(), await getScope(), mockShops);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const scope = await getScope();
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];

  const active = products.filter((p) => p.active);
  const low = active.filter((p) => ["Low stock", "Reorder level"].includes(stockStatus(p))).length;
  const out = active.filter((p) => stockStatus(p) === "Out of stock").length;
  const value = active.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0);

  return (
    <>
      <PageHeader
        eyebrow="Stock Management"
        title="Products"
        actions={<Button href="/stock/products/new">Add product</Button>}
      />
      <StockNav />

      <StatGrid min={200}>
        <StatCard label="Total products" value={formatQty(products.length)} hint={`${formatQty(active.length)} active`} />
        <StatCard label="Low stock" value={formatQty(low)} tone="warning" hint="At or below reorder level" />
        <StatCard label="Out of stock" value={formatQty(out)} tone="danger" />
        <StatCard label="Stock value" value={formatCompactLKR(value)} hint="At purchase price" />
      </StatGrid>

      <ProductTable products={products} businesses={businesses} shops={shops} />
    </>
  );
}