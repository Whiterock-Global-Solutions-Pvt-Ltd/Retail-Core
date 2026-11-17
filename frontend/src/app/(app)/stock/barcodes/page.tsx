import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StockNav } from "@/components/stock/StockNav";
import { BarcodeManager } from "@/components/stock/BarcodeManager";
import { getBarcodes, getProducts } from "@/lib/stock-data";
import { getScope } from "@/lib/scope-server";
import { scopeBusinesses, scopeByShop, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Barcode management" };

export default function BarcodesPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <BarcodesPageContent />
    </Suspense>
  );
}

async function BarcodesPageContent() {
  const [allProducts, allBarcodes, s] = await Promise.all([getProducts(), getBarcodes(), getScope()]);
  const products = scopeByShop(allProducts, s, mockShops);
  const inScopeIds = new Set(products.map((p) => p.id));
  const barcodes = allBarcodes.filter((b) => inScopeIds.has(b.productId));
  // Replace with fetches to /api/businesses/ and /api/shops/
  const scope = await getScope();
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];

  return (
    <>
      <PageHeader eyebrow="Stock Management" title="Barcode management" />
      <StockNav />
      <BarcodeManager products={products} barcodes={barcodes} businesses={businesses} shops={shops} />
    </>
  );
}