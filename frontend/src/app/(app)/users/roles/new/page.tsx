import { FormPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { RoleForm } from "@/components/users/RoleForm";
import { NoPermission } from "@/components/users/NoPermission";
import { getRoles } from "@/lib/users/data";
import { can } from "@/lib/users";
import { mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Add role" };

async function NewRolePageContent() {
  if (!can(mockUser, "users.roles.add")) return <NoPermission what="add roles" />;
  return (
    <>
      <PageHeader eyebrow="Roles & permissions" title="Add role" />
      <RoleForm roles={await getRoles()} />
    </>
  );
}

export default function NewRolePage() {
  return (
    <Suspense fallback={<FormPageSkeleton label="Loading" />}>
      <NewRolePageContent />
    </Suspense>
  );
}
