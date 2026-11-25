import { Suspense } from "react";
import type { Metadata } from "next";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { getPropertyLicences } from "@/lib/property/data";
import { LicencesView } from "@/components/property/LicencesView";
import { PropertyTabs } from "@/components/property/PropertyParts";

export const metadata: Metadata = { title: "Licences" };

export default function LicencesPage() {
  return (
    <Suspense
      fallback={
        <>
          <PropertyTabs />
          <TableSkeleton />
        </>
      }
    >
      <Licences />
    </Suspense>
  );
}

async function Licences() {
  return <LicencesView licences={await getPropertyLicences()} />;
}
