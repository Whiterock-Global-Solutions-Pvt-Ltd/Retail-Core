import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button, PageHeader } from "@/components";
import { getShops } from "@/lib/shops/data";
import { getScope } from "@/lib/scope/server";
import { scopeShops } from "@/lib/scope";
import { getWasteCollections } from "@/lib/property/data";
import { getSuppliers } from "@/lib/suppliers/data";
import { todayLocal } from "@/lib/utils/dates";
import { ShopTable } from "../../../components/shops/ShopTable";

export const metadata: Metadata = { title: "Shops" };

/** Server component: loads the shops (in the top-bar scope), then hands them to the client table. */
export default function ShopsPage() {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <ShopsPageContent />
    </Suspense>
  );
}

async function ShopsPageContent() {
  const [all, scope, suppliers] = await Promise.all([getShops(), getScope(), getSuppliers()]);
  // Supplier ID → name, for the Suppliers & deliveries column
  const supplierNames = Object.fromEntries(suppliers.map((s) => [s.id, s.name]));
  const shops = scopeShops(all, scope);

  return (
    <>
      
      {/* key: start fresh when the scope changes */}
      <ShopTable key={`${scope.businessId}|${scope.shopId}`} initialRows={shops} supplierNames={supplierNames} />
    </>
  );
}