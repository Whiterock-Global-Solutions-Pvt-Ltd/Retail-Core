import { Suspense } from "react";
import type { Metadata } from "next";
import { PageSkeleton } from "@/components";
import { getAllPurchases, getAllSupplierPayments, getSuppliers } from "@/lib/suppliers/data";
import { SupplierTabs } from "@/components/suppliers/SupplierTabs";
import { PaymentsView } from "@/components/suppliers/PaymentsView";

export const metadata: Metadata = { title: "Supplier payments" };

export default function SupplierPaymentsPage() {
  return (
    <>
      {/* The tabs (with the page's main button) are drawn by the list itself; plain tabs while it loads. */}
      <Suspense
        fallback={
          <>
            <SupplierTabs />
            <PageSkeleton label="Loading payments" />
          </>
        }
      >
        <SupplierPayments />
      </Suspense>
    </>
  );
}

async function SupplierPayments() {
  const [payments, purchases, suppliers] = await Promise.all([
    getAllSupplierPayments(),
    getAllPurchases(),
    getSuppliers(),
  ]);
  return <PaymentsView payments={payments} purchases={purchases} suppliers={suppliers} />;
}