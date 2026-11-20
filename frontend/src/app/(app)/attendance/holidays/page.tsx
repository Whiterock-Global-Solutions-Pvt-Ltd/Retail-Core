import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getEmployees, getHolidays } from "@/lib/attendance/data";
import { AttendanceTabs } from "../../../../components/attendance/AttendanceTabs";
import { HolidayManager } from "../../../../components/attendance/HolidayManager";

export const metadata: Metadata = { title: "Holidays" };

export default async function HolidaysPage() {
  const [employees, holidays] = await Promise.all([getEmployees(), getHolidays()]);

  return (
    <>
      <HolidayManager employees={employees} initialHolidays={holidays} />
    </>
  );
}