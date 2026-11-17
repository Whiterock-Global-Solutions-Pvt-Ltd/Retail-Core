import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees } from "@/lib/attendance";
import { AttendanceTabs } from "../AttendanceTabs";
import { AttendanceHistory } from "../history/AttendanceHistory";

export const metadata: Metadata = { title: "Attendance history" };

export default async function AttendanceHistoryPage() {
  const [employees, records] = await Promise.all([getEmployees(), getAttendance()]);

  return (
    <>
      <PageHeader eyebrow="Staff Attendance" title="Employee attendance history" />
      <AttendanceTabs />
      <AttendanceHistory employees={employees} records={records} />
    </>
  );
}