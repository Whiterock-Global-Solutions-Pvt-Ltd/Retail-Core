import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { SalesNav } from "@/components/sales/SalesNav";
import { DeliveryPlatformsTable } from "@/components/sales/DeliveryPlatformsTable";
import { getShops } from "@/lib/shops/data";
import { getReports } from "@/lib/reports/data";
import { getScope } from "@/lib/scope/server";
import { scopeByShop, scopeShops } from "@/lib/scope";
import { mockShops } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Delivery platforms" };

/** One row per shop (in the top-bar scope): its delivery apps and supplier delivery rules. */
async function DeliveryPlatformsContent() {
  await connection(); // per-request data (Cache Components)
  const [shops, reports, scope] = await Promise.all([getShops(), getReports(), getScope()]);
  const rows = scopeShops(shops, scope).map((s) => ({ id: s.id, name: s.name, delivery: s.delivery }));
  const pendingReviews = scopeByShop(reports, scope, mockShops).filter((r) => r.status === "Submitted").length;

  return (
    <>
      <SalesNav pendingReviews={pendingReviews} />
      <DeliveryPlatformsTable rows={rows} />
    </>
  );
}

export default function DeliveryPlatformsPage() {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading delivery platforms" />}>
      <DeliveryPlatformsContent />
    </Suspense>
  );
}
