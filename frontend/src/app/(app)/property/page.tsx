import { Suspense } from "react";
import type { Metadata } from "next";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { getMaintenanceRequests, getPropertyAssets } from "@/lib/property/data";
import { AssetsView } from "@/components/property/AssetsView";
import { PropertyTabs } from "@/components/property/PropertyParts";

export const metadata: Metadata = { title: "Property assets" };

export default function PropertyAssetsPage() {
  return (
    // The tabs (with the page's main button) are drawn by the view itself; plain tabs while it loads.
    <Suspense
      fallback={
        <>
          <PropertyTabs />
          <TableSkeleton />
        </>
      }
    >
      <PropertyAssets />
    </Suspense>
  );
}

async function PropertyAssets() {
  const [assets, maintenance] = await Promise.all([getPropertyAssets(), getMaintenanceRequests()]);
  return <AssetsView assets={assets} maintenance={maintenance} />;
}
