import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getEmploymentHistory, getStaff } from "@/lib/staff";
import { StaffTabs } from "../StaffTabs";
import { EmploymentHistory } from "../history/EmploymentHistory";

export const metadata: Metadata = { title: "Employment history" };

export default async function EmploymentHistoryPage() {
  const [staff, events] = await Promise.all([getStaff(), getEmploymentHistory()]);

  return (
    <>
      <PageHeader eyebrow="Staff Management" title="Employment history" />
      <StaffTabs />
      <EmploymentHistory staff={staff} events={events} />
    </>
  );
}