import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { mockShopRows } from "@/lib/mock-data";
import { ShopTable } from "./ShopTable";

export const metadata: Metadata = { title: "Shops" };

/**
 * Example list page. Server component: fetch the rows here
 * (e.g. `await fetch(`${process.env.API_URL}/shops/`)`) and pass them to the client table.
 */
export default function ShopsPage() {
  const rows = mockShopRows;
  const active = rows.filter((r) => r.status === "Active").length;

  return (
    <>
      <PageHeader
        eyebrow="Shop Management"
        title="Shops & branches"
        actions={
          <Button href="/shops/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            Add new shop
          </Button>
        }
      />
      <StatGrid>
        <StatCard label="Total shops" value={rows.length} />
        <StatCard label="Active" value={active} tone="success" />
        <StatCard label="Inactive" value={rows.length - active} />
        <StatCard label="Businesses" value={new Set(rows.map((r) => r.business)).size} />
      </StatGrid>
      <ShopTable rows={rows} />
    </>
  );
}
