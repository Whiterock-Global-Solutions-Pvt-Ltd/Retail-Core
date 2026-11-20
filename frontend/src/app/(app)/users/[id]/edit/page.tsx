import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { UserForm } from "@/components/users/UserForm";
import { NoPermission } from "@/components/users/NoPermission";
import { getRoles, getUser, getUsers } from "@/lib/users/data";
import { can } from "@/lib/users";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Edit user" };

async function EditUserPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!can(mockUser, "users.manage")) return <NoPermission what="edit users" />;
  const [user, users, roles] = await Promise.all([getUser(id), getUsers(), getRoles()]);
  if (!user) notFound();
  return (
    <>
      <PageHeader eyebrow={`Users & roles · ${user.id}`} title={`Edit ${user.fullName}`} />
      <UserForm
        user={user}
        users={users}
        roles={roles}
        businesses={mockBusinesses}
        shops={mockShops}
        actorId={mockUser.id}
      />
    </>
  );
}

export default function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <EditUserPageContent params={params} />
    </Suspense>
  );
}
