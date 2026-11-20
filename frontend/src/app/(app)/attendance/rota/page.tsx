import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getEmployees, getHolidays, getRota } from "@/lib/attendance/data";
import { AttendanceTabs } from "../../../../components/attendance/AttendanceTabs";
import { WeeklyRota } from "../../../../components/attendance/WeeklyRota";

export const metadata: Metadata = { title: "Weekly rota" };

export default async function WeeklyRotaPage() {
  const [employees, shifts, holidays] = await Promise.all([getEmployees(), getRota(), getHolidays()]);

  return (
    <>
      <AttendanceTabs />
      <WeeklyRota employees={employees} initialShifts={shifts} holidays={holidays} />
    </>
  );
}