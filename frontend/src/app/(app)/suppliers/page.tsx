import { TableSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getSuppliers } from "@/lib/suppliers/data";
import { SupplierTabs } from "@/components/suppliers/SupplierTabs";
import { SupplierTable } from "@/components/suppliers/SupplierTable";

export const metadata: Metadata = { title: "Suppliers" };

export default function SuppliersPage() {
  return (
    <>
      <SupplierTabs
        actions={
          <Button href="/suppliers/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            Add supplier
          </Button>
        }
      />
      <Suspense fallback={<TableSkeleton />}>
        <Suppliers />
      </Suspense>
    </>
  );
}

async function Suppliers() {
  return <SupplierTable rows={await getSuppliers()} />;
}