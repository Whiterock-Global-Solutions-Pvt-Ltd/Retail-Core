import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees, getWageInputs } from "@/lib/attendance";
import { AttendanceTabs } from "../AttendanceTabs";
import { WageReport } from "../wages/WageReport";

export const metadata: Metadata = { title: "Staff wage reports" };

export default async function WageReportsPage() {
  const [employees, records, { approvals, advances }] = await Promise.all([getEmployees(), getAttendance(), getWageInputs()]);

  return (
    <>
      <PageHeader eyebrow="Staff Attendance" title="Staff wage reports by branch" />
      <AttendanceTabs />
      <WageReport employees={employees} records={records} initialApprovals={approvals} advances={advances} />
    </>
  );
}