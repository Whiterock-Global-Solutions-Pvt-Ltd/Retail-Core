import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { SupplierForm } from "../SupplierForm";

export const metadata: Metadata = { title: "Add supplier" };

export default function NewSupplierPage() {
  return (
    <>
      <PageHeader title="Add supplier" back={{ href: "/suppliers", label: "Back to suppliers" }} />
      <SupplierForm />
    </>
  );
}