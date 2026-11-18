import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { getStaff, nextShareCode } from "@/lib/staff";
import { StaffForm } from "@/components/staff/StaffForm";
import { StaffTabs } from "@/components/staff/StaffTabs";

export const metadata: Metadata = { title: "Add employee" };

export default async function NewEmployeePage() {
  const staff = await getStaff();

  return (
    <>
      <PageHeader title="Add employee" />
      <StaffForm existing={staff.map(({ id, shareCode, nic }) => ({ id, shareCode, nic }))} nextCode={nextShareCode(staff)} />
    </>
  );
}