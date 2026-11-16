import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button, PageHeader, StatCard, StatGrid } from "@/components";
import { formatCurrency } from "@/lib/utils";
import { getAllPurchases, getSuppliers, outstandingOf } from "@/lib/suppliers";
import { SupplierTable } from "./SupplierTable";

export const metadata: Metadata = { title: "Suppliers" };

export default async function SuppliersPage() {
  const [suppliers, purchases] = await Promise.all([getSuppliers(), getAllPurchases()]);

  const active = suppliers.filter((s) => s.status === "Active").length;
  const outstanding = outstandingOf(purchases);
  const overdue = purchases.filter((p) => p.status === "Overdue").length;

  return (
    <>
      <PageHeader
        eyebrow="Supplier Management"
        title="Suppliers"
        actions={
          <Button href="/suppliers/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            Add supplier
          </Button>
        }
      />
      <StatGrid>
        <StatCard label="Total suppliers" value={suppliers.length} />
        <StatCard label="Active" value={active} tone="success" />
        <StatCard label="Outstanding balance" value={formatCurrency(outstanding)} hint="Owed across all suppliers" />
        <StatCard
          label="Overdue purchase orders"
          value={overdue}
          tone={overdue > 0 ? "danger" : "default"}
          hint={overdue > 0 ? "Past their due date" : "Nothing overdue"}
        />
      </StatGrid>
      <SupplierTable rows={suppliers} />
    </>
  );
}