import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StockNav } from "@/components/stock/StockNav";
import { ProductForm } from "@/components/stock/ProductForm";
import { getBarcodes, getProduct, getProducts } from "@/lib/stock-data";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Edit ${id}` };
}

export default function EditProductPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <EditProductPageContent params={params} />
    </Suspense>
  );
}

async function EditProductPageContent({ params }: Props) {
  const { id } = await params;
  const [product, products, barcodes] = await Promise.all([getProduct(id), getProducts(), getBarcodes()]);
  if (!product) notFound();

  // Replace with fetches to /api/businesses/, /api/shops/, /api/me/
  const [businesses, shops, user] = [mockBusinesses, mockShops, mockUser];

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href={`/stock/products/${product.id}`} className="text-[13px] font-medium text-brand no-underline hover:underline">
          ← Back to {product.name}
        </Link>
        <h1 className="m-0 text-[28px] font-bold">Edit product</h1>
      </header>
      <StockNav />
      <ProductForm
        businesses={businesses}
        shops={shops}
        products={products}
        barcodes={barcodes}
        currentUser={user}
        product={product}
      />
    </>
  );
}