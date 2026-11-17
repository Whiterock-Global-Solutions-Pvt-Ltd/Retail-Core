import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getEmployees, getHolidays } from "@/lib/attendance";
import { AttendanceTabs } from "../AttendanceTabs";
import { HolidayManager } from "../holidays/HolidayManager";

export const metadata: Metadata = { title: "Holidays" };

export default async function HolidaysPage() {
  const [employees, holidays] = await Promise.all([getEmployees(), getHolidays()]);

  return (
    <>
      <PageHeader eyebrow="Staff Attendance" title="Holiday management" />
      <AttendanceTabs />
      <HolidayManager employees={employees} initialHolidays={holidays} />
    </>
  );
}