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
      <header className="flex flex-col gap-1.5">
        <Link href="/stock/products" className="text-[13px] font-medium text-brand no-underline hover:underline">
          ← Back to products
        </Link>
        <h1 className="m-0 text-[28px] font-bold">Add product</h1>
      </header>
      <StockNav />
      <ProductForm businesses={businesses} shops={shops} products={products} barcodes={barcodes} currentUser={user} />
    </>
  );
}