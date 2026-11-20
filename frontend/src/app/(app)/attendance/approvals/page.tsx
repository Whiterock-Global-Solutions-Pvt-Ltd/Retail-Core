import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees } from "@/lib/attendance/data";
import { AttendanceTabs } from "../../../../components/attendance/AttendanceTabs";
import { HoursApproval } from "../../../../components/attendance/HoursApproval";

export const metadata: Metadata = { title: "Working hours approval" };

export default async function HoursApprovalPage() {
  const [employees, records] = await Promise.all([getEmployees(), getAttendance()]);

  return (
    <>
      <AttendanceTabs />
      <HoursApproval employees={employees} initialRecords={records} />
    </>
  );
}