import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { UsersNav } from "@/components/users/UserBits";
import { UserTable } from "@/components/users/UserTable";
import { getRoles, getUsers } from "@/lib/user-data";
import { can } from "@/lib/users";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Users & roles" };

async function UsersPageContent({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  const [users, roles] = await Promise.all([getUsers(), getRoles()]);
  const canManage = can(mockUser, "users.manage");

  return (
    <>
      <PageHeader
        eyebrow="Administration & Security"
        title="Users & roles"
        actions={canManage ? <Button href="/users/new">+ Add user</Button> : undefined}
      />
      <UsersNav current="users" />
      <UserTable
        users={users}
        roles={roles}
        businesses={mockBusinesses}
        shops={mockShops}
        actorId={mockUser.id}
        canManage={canManage}
        initialRole={roles.some((r) => r.id === role) ? role : ""}
      />
    </>
  );
}

export default function UsersPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <UsersPageContent searchParams={searchParams} />
    </Suspense>
  );
}
