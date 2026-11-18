import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { StockNav } from "@/components/stock/StockNav";
import { ProductForm } from "@/components/stock/ProductForm";
import { getBarcodes, getProducts } from "@/lib/stock-data";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Add product" };

export default function AddProductPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <AddProductPageContent />
    </Suspense>
  );
}

async function AddProductPageContent() {
  const [products, barcodes] = await Promise.all([getProducts(), getBarcodes()]);
  // Replace with fetches to /api/businesses/, /api/shops/, /api/me/
  const [businesses, shops, user] = [mockBusinesses, mockShops, mockUser];

  return (
    <>
      <StockNav />
      <ProductForm businesses={businesses} shops={shops} products={products} barcodes={barcodes} currentUser={user} />
    </>
  );
}