import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees } from "@/lib/attendance";
import { AttendanceTabs } from "../AttendanceTabs";
import { HoursApproval } from "../approvals/HoursApproval";

export const metadata: Metadata = { title: "Working hours approval" };

export default async function HoursApprovalPage() {
  const [employees, records] = await Promise.all([getEmployees(), getAttendance()]);

  return (
    <>
      <PageHeader eyebrow="Staff Attendance" title="Working hours approval" />
      <AttendanceTabs />
      <HoursApproval employees={employees} initialRecords={records} />
    </>
  );
}