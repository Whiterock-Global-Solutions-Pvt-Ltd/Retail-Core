import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees } from "@/lib/attendance/data";
import { AttendanceTabs } from "../../../../components/attendance/AttendanceTabs";
import { OvertimeList } from "../../../../components/attendance/OvertimeList";

export const metadata: Metadata = { title: "Overtime" };

export default async function OvertimePage() {
  const [employees, records] = await Promise.all([getEmployees(), getAttendance()]);

  return (
    <>
      <AttendanceTabs />
      <OvertimeList employees={employees} records={records} />
    </>
  );
}