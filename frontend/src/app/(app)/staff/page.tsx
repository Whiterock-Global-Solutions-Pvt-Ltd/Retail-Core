import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { Button, PageHeader } from "@/components";
import { getAttendance } from "@/lib/attendance";
import { getStaff } from "@/lib/staff";
import { StaffTable } from "../staff/StaffTable";
import { StaffTabs } from "./StaffTabs";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage() {
  const [staff, attendance] = await Promise.all([getStaff(), getAttendance()]);

  // How many attendance records each employee has (employees with records can't be deleted)
  const attendanceCount: Record<string, number> = {};
  for (const a of attendance) attendanceCount[a.employeeId] = (attendanceCount[a.employeeId] ?? 0) + 1;

  return (
    <>
      <PageHeader
        eyebrow="Staff Management"
        title="Staff"
        actions={
          <Button href="/staff/new" icon={<UserPlus className="size-4" aria-hidden="true" />}>
            Add employee
          </Button>
        }
      />
      <StaffTabs />
      <StaffTable initialRows={staff} attendanceCount={attendanceCount} />
    </>
  );
}