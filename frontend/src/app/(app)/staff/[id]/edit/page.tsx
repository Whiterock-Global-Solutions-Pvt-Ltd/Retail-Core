import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, PageSkeleton } from "@/components";
import { nextShareCode } from "@/lib/staff";
import { getStaff, getStaffDocuments, getStaffMember } from "@/lib/staff/data";
import { StaffForm } from "@/components/staff/StaffForm";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const member = await getStaffMember(id);
  return { title: member ? `Edit ${member.name}` : "Employee not found" };
}

export default function EditEmployeePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading employee" />}>
      <EditEmployee params={params} />
    </Suspense>
  );
}

async function EditEmployee({ params }: Props) {
  const { id } = await params;
  const [member, staff, documents] = await Promise.all([getStaffMember(id), getStaff(), getStaffDocuments(id)]);
  if (!member) notFound();

  return (
    <>
      <PageHeader title={`Edit ${member.name}`} back={{ href: `/staff/${member.id}`, label: "Back to profile" }} />
      <StaffForm
        member={member}
        documents={documents}
        existing={staff.map(({ id, shareCode, nic }) => ({ id, shareCode, nic }))}
        nextCode={nextShareCode(staff)}
      />
    </>
  );
}