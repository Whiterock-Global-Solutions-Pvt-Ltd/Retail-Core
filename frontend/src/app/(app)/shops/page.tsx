import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button, PageHeader } from "@/components";
import { getShops } from "@/lib/shops";
import { ShopTable } from "./ShopTable";

export const metadata: Metadata = { title: "Shops" };

/** Server component: loads the shops, then hands them to the client table. */
export default async function ShopsPage() {
  const shops = await getShops();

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
      <ShopTable initialRows={shops} />
    </>
  );
}