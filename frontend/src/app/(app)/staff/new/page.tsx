import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getStaff, nextShareCode } from "@/lib/staff";
import { StaffForm } from "../StaffForm";
import { StaffTabs } from "../StaffTabs";

export const metadata: Metadata = { title: "Add employee" };

export default async function NewEmployeePage() {
  const staff = await getStaff();

  return (
    <>
      <PageHeader eyebrow="Staff Management" title="Add employee" />
      <StaffTabs />
      <StaffForm existing={staff.map(({ id, shareCode, nic }) => ({ id, shareCode, nic }))} nextCode={nextShareCode(staff)} />
    </>
  );
}