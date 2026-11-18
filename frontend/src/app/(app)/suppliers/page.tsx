import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button, PageHeader, StatCard, StatGrid } from "@/components";
import { formatCurrency } from "@/lib/utils";
import { getAllPurchases, getSuppliers, outstandingOf } from "@/lib/suppliers";
import { SupplierTable } from "../../../components/suppliers/SupplierTable";

export const metadata: Metadata = { title: "Suppliers" };

export default async function SuppliersPage() {
  const [suppliers, purchases] = await Promise.all([getSuppliers(), getAllPurchases()]);

  const active = suppliers.filter((s) => s.status === "Active").length;
  const outstanding = outstandingOf(purchases);
  const overdue = purchases.filter((p) => p.status === "Overdue").length;

  return (
    <>
      <SupplierTable rows={suppliers} />
    </>
  );
}