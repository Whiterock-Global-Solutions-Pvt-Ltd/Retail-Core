import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees } from "@/lib/attendance/data";
import { HoursApproval } from "../../../../components/attendance/HoursApproval";

export const metadata: Metadata = { title: "Working hours approval" };

export default async function HoursApprovalPage() {
  const [employees, records] = await Promise.all([getEmployees(), getAttendance()]);

  return (
    // The tabs (with Approve / Reject selected) are drawn by HoursApproval
    <HoursApproval employees={employees} initialRecords={records} />
  );
}