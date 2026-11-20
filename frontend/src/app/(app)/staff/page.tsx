import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { Button, PageHeader } from "@/components";
import { getAttendance } from "@/lib/attendance/data";
import { getStaff } from "@/lib/staff/data";
import { StaffTable } from "@/components/staff/StaffTable";
import { StaffTabs } from "@/components/staff/StaffTabs";
import { Plus} from "lucide-react";
export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage() {
  const [staff, attendance] = await Promise.all([getStaff(), getAttendance()]);

  // How many attendance records each employee has (employees with records can't be deleted)
  const attendanceCount: Record<string, number> = {};
  for (const a of attendance) attendanceCount[a.employeeId] = (attendanceCount[a.employeeId] ?? 0) + 1;

  return (
    <>
      <StaffTabs 
        actions={
          <Button href="/staff/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            Add employee
          </Button>
        }
      />
      <StaffTable initialRows={staff} attendanceCount={attendanceCount} />
    </>
  );
}