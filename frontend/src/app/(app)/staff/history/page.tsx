import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getEmploymentHistory, getStaff } from "@/lib/staff";
import { StaffTabs } from "@/components/staff/StaffTabs";
import { EmploymentHistory } from "../history/EmploymentHistory";

export const metadata: Metadata = { title: "Employment history" };

export default async function EmploymentHistoryPage() {
  const [staff, events] = await Promise.all([getStaff(), getEmploymentHistory()]);

  return (
    <>
      <EmploymentHistory staff={staff} events={events} />
    </>
  );
}