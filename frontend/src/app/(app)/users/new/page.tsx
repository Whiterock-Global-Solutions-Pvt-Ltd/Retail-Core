import { FormPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { UserForm } from "@/components/users/UserForm";
import { NoPermission } from "@/components/users/NoPermission";
import { getRoles, getUsers } from "@/lib/users/data";
import { can } from "@/lib/users";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Add user" };

async function NewUserPageContent() {
  if (!can(mockUser, "users.users.add")) return <NoPermission what="add users" />;
  const [users, roles] = await Promise.all([getUsers(), getRoles()]);
  return (
    <>
      <PageHeader eyebrow="Users & roles" title="Add user" />
      <UserForm users={users} roles={roles} businesses={mockBusinesses} shops={mockShops} actorId={mockUser.id} />
    </>
  );
}

export default function NewUserPage() {
  return (
    <Suspense fallback={<FormPageSkeleton label="Loading" />}>
      <NewUserPageContent />
    </Suspense>
  );
}
