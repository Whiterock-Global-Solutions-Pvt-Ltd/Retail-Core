import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getEmployees, getRota } from "@/lib/attendance";
import { AttendanceTabs } from "./AttendanceTabs";
import { DailyAttendance } from "../attendance/DailyAttendance";

export const metadata: Metadata = { title: "Daily attendance" };

export default async function DailyAttendancePage() {
  const [employees, records, rota] = await Promise.all([getEmployees(), getAttendance(), getRota()]);

  return (
    <>
      <PageHeader eyebrow="Staff Attendance" title="Daily attendance" />
      <AttendanceTabs />
      <DailyAttendance employees={employees} initialRecords={records} rota={rota} />
    </>
  );
}