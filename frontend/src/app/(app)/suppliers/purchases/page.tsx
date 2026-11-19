import { Suspense } from "react";
import type { Metadata } from "next";
import { PageSkeleton } from "@/components";
import { getAllPurchases, getSuppliers } from "@/lib/supplier-data";
import { getProducts } from "@/lib/stock-data";
import { SupplierTabs } from "../SupplierTabs";
import { PurchasesView } from "../PurchasesView";

export const metadata: Metadata = { title: "Purchase orders" };

export default function PurchaseOrdersPage() {
  return (
    <>
      <SupplierTabs />
      <Suspense fallback={<PageSkeleton label="Loading purchase orders" />}>
        <PurchaseOrders />
      </Suspense>
    </>
  );
}

async function PurchaseOrders() {
  const [purchases, suppliers, products] = await Promise.all([getAllPurchases(), getSuppliers(), getProducts()]);
  return <PurchasesView purchases={purchases} suppliers={suppliers} products={products} />;
}