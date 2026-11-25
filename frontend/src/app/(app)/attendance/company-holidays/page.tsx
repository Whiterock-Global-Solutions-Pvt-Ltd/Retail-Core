import { Suspense } from "react";
import type { Metadata } from "next";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { getCompanyHolidays } from "@/lib/attendance/data";
import { AttendanceTabs } from "@/components/attendance/AttendanceTabs";
import { CompanyHolidays } from "@/components/attendance/CompanyHolidays";

export const metadata: Metadata = { title: "Company holidays" };

export default function CompanyHolidaysPage() {
  return (
    // The tabs (with "Add company holiday") are drawn by the list itself; plain tabs while it loads.
    <Suspense
      fallback={
        <>
          <AttendanceTabs />
          <TableSkeleton />
        </>
      }
    >
      <CompanyHolidaysContent />
    </Suspense>
  );
}

async function CompanyHolidaysContent() {
  return <CompanyHolidays initialHolidays={await getCompanyHolidays()} />;
}
