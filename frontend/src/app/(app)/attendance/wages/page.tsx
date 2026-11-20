import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees, getWageInputs } from "@/lib/attendance/data";
import { AttendanceTabs } from "../../../../components/attendance/AttendanceTabs";
import { WageReport } from "../../../../components/attendance/WageReport";

export const metadata: Metadata = { title: "Staff wage reports" };

export default async function WageReportsPage() {
  const [employees, records, { approvals, advances }] = await Promise.all([getEmployees(), getAttendance(), getWageInputs()]);

  return (
    <>
      <AttendanceTabs />
      <WageReport employees={employees} records={records} initialApprovals={approvals} advances={advances} />
    </>
  );
}