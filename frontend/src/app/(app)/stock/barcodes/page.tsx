import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StockNav } from "@/components/stock/StockNav";
import { BarcodeManager } from "@/components/stock/BarcodeManager";
import { getBarcodes, getProducts } from "@/lib/stock-data";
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
  const [products, barcodes] = await Promise.all([getProducts(), getBarcodes()]);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const [businesses, shops] = [mockBusinesses, mockShops];

  return (
    <>
      <PageHeader eyebrow="Stock Management" title="Barcode management" />
      <StockNav />
      <BarcodeManager products={products} barcodes={barcodes} businesses={businesses} shops={shops} />
    </>
  );
}