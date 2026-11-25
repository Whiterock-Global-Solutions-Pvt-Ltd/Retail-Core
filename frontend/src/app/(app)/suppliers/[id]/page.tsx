import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { Button, PageHeader, PageSkeleton } from "@/components";
import { getSupplier, getSupplierProfile, getSuppliers } from "@/lib/suppliers/data";
import { getProducts } from "@/lib/stock/data";
import { SupplierProfile } from "@/components/suppliers/SupplierProfile";

import { Can } from "@/components/providers/AppProvider";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supplier = await getSupplier(id);
  return { title: supplier ? supplier.name : "Supplier not found" };
}

export default function SupplierProfilePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading supplier" />}>
      <SupplierProfileContent params={params} />
    </Suspense>
  );
}

async function SupplierProfileContent({ params }: Props) {
  const { id } = await params;
  const [data, suppliers, stockProducts] = await Promise.all([getSupplierProfile(id), getSuppliers(), getProducts()]);
  if (!data) notFound();

  return (
    <>
      <PageHeader
        title={data.supplier.name}
        actions={
          <Can area="suppliers.list" action="edit">
            <Button
              href={`/suppliers/${data.supplier.id}/edit`}
              variant="secondary"
              icon={<Pencil className="size-4" aria-hidden="true" />}
            >
              Edit supplier
            </Button>
          </Can>
        }
      />
      <SupplierProfile data={data} suppliers={suppliers} stockProducts={stockProducts} />
    </>
  );
}