import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getEmployees, getHolidays, getRota } from "@/lib/attendance";
import { AttendanceTabs } from "../AttendanceTabs";
import { WeeklyRota } from "../rota/WeeklyRota";

export const metadata: Metadata = { title: "Weekly rota" };

export default async function WeeklyRotaPage() {
  const [employees, shifts, holidays] = await Promise.all([getEmployees(), getRota(), getHolidays()]);

  return (
    <>
      <PageHeader eyebrow="Staff Attendance" title="Weekly rota" />
      <AttendanceTabs />
      <WeeklyRota employees={employees} initialShifts={shifts} holidays={holidays} />
    </>
  );
}