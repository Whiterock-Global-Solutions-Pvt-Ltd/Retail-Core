import { Suspense } from "react";
import type { Metadata } from "next";
import { PageSkeleton } from "@/components";
import { getAllPurchases, getSuppliers } from "@/lib/suppliers/data";
import { getProducts } from "@/lib/stock/data";
import { SupplierTabs } from "@/components/suppliers/SupplierTabs";
import { PurchasesView } from "@/components/suppliers/PurchasesView";

export const metadata: Metadata = { title: "Purchase orders" };

export default function PurchaseOrdersPage() {
  return (
    <>
      {/* The tabs (with the page's main button) are drawn by the list itself; plain tabs while it loads. */}
      <Suspense
        fallback={
          <>
            <SupplierTabs />
            <PageSkeleton label="Loading purchase orders" />
          </>
        }
      >
        <PurchaseOrders />
      </Suspense>
    </>
  );
}

async function PurchaseOrders() {
  const [purchases, suppliers, products] = await Promise.all([getAllPurchases(), getSuppliers(), getProducts()]);
  return <PurchasesView purchases={purchases} suppliers={suppliers} products={products} />;
}