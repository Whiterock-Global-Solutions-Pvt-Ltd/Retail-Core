import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { SupplierForm } from "../../../../components/suppliers/SupplierForm";

export const metadata: Metadata = { title: "Add supplier" };

export default function NewSupplierPage() {
  return (
    <>
      <SupplierForm />
    </>
  );
}