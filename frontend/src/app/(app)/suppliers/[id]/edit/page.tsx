import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, PageSkeleton } from "@/components";
import { getAllPurchases, getSupplier, getSupplierDocuments } from "@/lib/suppliers/data";
import { outstandingOf } from "@/lib/suppliers";
import { SupplierForm } from "../../../../../components/suppliers/SupplierForm";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supplier = await getSupplier(id);
  return { title: supplier ? `Edit ${supplier.name}` : "Supplier not found" };
}

export default function EditSupplierPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading supplier" />}>
      <EditSupplier params={params} />
    </Suspense>
  );
}

async function EditSupplier({ params }: Props) {
  const { id } = await params;
    const [supplier, documents, purchases] = await Promise.all([
    getSupplier(id),
    getSupplierDocuments(id),
    getAllPurchases(),
  ]);
  if (!supplier) notFound();

  return (
    <>
      <SupplierForm
        supplier={supplier}
        documents={documents}
        outstanding={outstandingOf(purchases.filter((p) => p.supplierId === supplier.id))}
      />
    </>
  );
}