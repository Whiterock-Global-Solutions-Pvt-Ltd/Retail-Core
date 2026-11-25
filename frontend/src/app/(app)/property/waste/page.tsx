import { Suspense } from "react";
import type { Metadata } from "next";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { getWasteCollections } from "@/lib/property/data";
import { WasteView } from "@/components/property/WasteView";
import { PropertyTabs } from "@/components/property/PropertyParts";

export const metadata: Metadata = { title: "Waste collection" };

export default function WastePage() {
  return (
    <Suspense
      fallback={
        <>
          <PropertyTabs />
          <TableSkeleton />
        </>
      }
    >
      <Waste />
    </Suspense>
  );
}

async function Waste() {
  return <WasteView collections={await getWasteCollections()} />;
}
