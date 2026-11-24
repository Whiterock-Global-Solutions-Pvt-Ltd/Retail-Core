import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees } from "@/lib/attendance/data";
import { OvertimeList } from "../../../../components/attendance/OvertimeList";

export const metadata: Metadata = { title: "Overtime" };

export default async function OvertimePage() {
  const [employees, records] = await Promise.all([getEmployees(), getAttendance()]);

  return (
    // The tabs (with "Overtime rules") are drawn by OvertimeList
    <OvertimeList employees={employees} records={records} />
  );
}