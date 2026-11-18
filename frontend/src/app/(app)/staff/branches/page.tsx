import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getBranchAssignments, getStaff } from "@/lib/staff";
import { StaffTabs } from "@/components/staff/StaffTabs";
import { BranchAssignments } from "../branches/BranchAssignments";

export const metadata: Metadata = { title: "Branch assignments" };

export default async function BranchAssignmentsPage() {
  const [staff, assignments] = await Promise.all([getStaff(), getBranchAssignments()]);

  return (
    <>
      <BranchAssignments staff={staff} initialAssignments={assignments} />
    </>
  );
}