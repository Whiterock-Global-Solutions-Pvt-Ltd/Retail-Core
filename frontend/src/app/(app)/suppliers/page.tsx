import { Suspense } from "react";
import type { Metadata } from "next";
import { PageSkeleton } from "@/components";
import { getSuppliers } from "@/lib/supplier-data";
import { SupplierTabs } from "./SupplierTabs";
import { SupplierTable } from "@/components/suppliers/SupplierTable";

export const metadata: Metadata = { title: "Suppliers" };

export default function SuppliersPage() {
  return (
    <>
      <SupplierTabs />
      <Suspense fallback={<PageSkeleton label="Loading suppliers" />}>
        <Suppliers />
      </Suspense>
    </>
  );
}

async function Suppliers() {
  return <SupplierTable rows={await getSuppliers()} />;
}