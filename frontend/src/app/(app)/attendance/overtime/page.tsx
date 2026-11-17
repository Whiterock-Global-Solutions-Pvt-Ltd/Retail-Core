import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees } from "@/lib/attendance";
import { AttendanceTabs } from "../AttendanceTabs";
import { OvertimeList } from "../overtime/OvertimeList";

export const metadata: Metadata = { title: "Overtime" };

export default async function OvertimePage() {
  const [employees, records] = await Promise.all([getEmployees(), getAttendance()]);

  return (
    <>
      <PageHeader eyebrow="Staff Attendance" title="Overtime management" />
      <AttendanceTabs />
      <OvertimeList employees={employees} records={records} />
    </>
  );
}