import { ListPageSkeleton } from "@/components/ui/Skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { StockNav } from "@/components/stock/StockNav";
import { ProductTable, type ProductStatusFilter } from "@/components/stock/ProductTable";
import { getProducts } from "@/lib/stock/data";
import { STOCK_STATUSES, formatCompactLKR, formatQty, stockStatus } from "@/lib/stock";
import { getScope } from "@/lib/scope/server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock/data";


import { Can } from "@/components/providers/AppProvider";
export const metadata: Metadata = { title: "Products" };

/** Status values a link may open the list with, e.g. ?status=restock from the top-bar stock warning. */
const STATUS_FILTERS: ProductStatusFilter[] = [...STOCK_STATUSES, "Inactive", "restock"];

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <ProductsPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductsPageContent({ searchParams }: { searchParams: SearchParams }) {
  const { status } = await searchParams;
  const initialStatus = STATUS_FILTERS.find((s) => s === status) ?? "";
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
      <StockNav
        actions={
          <Can area="stock.products" action="add">
            <Button href="/stock/products/new">Add product</Button>
          </Can>
        }
      />
      <ProductTable key={initialStatus} products={products} businesses={businesses} shops={shops} initialStatus={initialStatus} />
    </>
  );
}