import { Suspense } from "react";
import type { Metadata } from "next";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { getWasteCollections } from "@/lib/property/data";
import { getShops } from "@/lib/shops/data";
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
  const [collections, shops] = await Promise.all([getWasteCollections(), getShops()]);
  // Collection frequency set on each shop (Shop Management › Waste Management)
  const frequencies = Object.fromEntries(
    shops.filter((s) => s.waste?.frequency).map((s) => [s.id, s.waste!.frequency!]),
  );
  return <WasteView collections={collections} frequencies={frequencies} />;
}
