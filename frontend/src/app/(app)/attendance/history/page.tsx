import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees } from "@/lib/attendance/data";
import { AttendanceTabs } from "../../../../components/attendance/AttendanceTabs";
import { AttendanceHistory } from "../../../../components/attendance/AttendanceHistory";

export const metadata: Metadata = { title: "Attendance history" };

export default async function AttendanceHistoryPage() {
  const [employees, records] = await Promise.all([getEmployees(), getAttendance()]);

  return (
    <>
      <AttendanceTabs />
      <AttendanceHistory employees={employees} records={records} />
    </>
  );
}