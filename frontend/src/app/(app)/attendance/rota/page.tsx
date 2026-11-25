import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getCompanyHolidays, getEmployees, getHolidays, getRota } from "@/lib/attendance/data";
import { AttendanceTabs } from "../../../../components/attendance/AttendanceTabs";
import { WeeklyRota } from "../../../../components/attendance/WeeklyRota";

export const metadata: Metadata = { title: "Weekly rota" };

export default async function WeeklyRotaPage() {
  const [employees, shifts, holidays, companyHolidays] = await Promise.all([getEmployees(), getRota(), getHolidays(), getCompanyHolidays()]);

  return (
    <>
      <AttendanceTabs />
      <WeeklyRota employees={employees} initialShifts={shifts} holidays={holidays} companyHolidays={companyHolidays} />
    </>
  );
}