import { Suspense } from "react";
import type { Metadata } from "next";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { getMaintenanceRequests, getPropertyAssets } from "@/lib/property/data";
import { MaintenanceView } from "@/components/property/MaintenanceView";
import { PropertyTabs } from "@/components/property/PropertyParts";

export const metadata: Metadata = { title: "Maintenance requests" };

export default function MaintenancePage() {
  return (
    <Suspense
      fallback={
        <>
          <PropertyTabs />
          <TableSkeleton />
        </>
      }
    >
      <Maintenance />
    </Suspense>
  );
}

async function Maintenance() {
  const [requests, assets] = await Promise.all([getMaintenanceRequests(), getPropertyAssets()]);
  return <MaintenanceView requests={requests} assets={assets} />;
}
