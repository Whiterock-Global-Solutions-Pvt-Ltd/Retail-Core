import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getBranchAssignments, getStaff } from "@/lib/staff";
import { StaffTabs } from "../StaffTabs";
import { BranchAssignments } from "../branches/BranchAssignments";

export const metadata: Metadata = { title: "Branch assignments" };

export default async function BranchAssignmentsPage() {
  const [staff, assignments] = await Promise.all([getStaff(), getBranchAssignments()]);

  return (
    <>
      <PageHeader eyebrow="Staff Management" title="Branch assignments" />
      <StaffTabs />
      <BranchAssignments staff={staff} initialAssignments={assignments} />
    </>
  );
}