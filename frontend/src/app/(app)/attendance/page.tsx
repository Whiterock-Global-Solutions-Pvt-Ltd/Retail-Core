import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getAttendance, getCompanyHolidays, getEmployees, getRota } from "@/lib/attendance/data";
import { DailyAttendance } from "../../../components/attendance/DailyAttendance";

export const metadata: Metadata = { title: "Daily attendance" };

export default async function DailyAttendancePage() {
  const [employees, records, rota, companyHolidays] = await Promise.all([getEmployees(), getAttendance(), getRota(), getCompanyHolidays()]);

  return (
    // The tabs (with Export and Bulk attendance) are drawn by DailyAttendance, which holds the records.
    <DailyAttendance employees={employees} initialRecords={records} rota={rota} companyHolidays={companyHolidays} />
  );
}