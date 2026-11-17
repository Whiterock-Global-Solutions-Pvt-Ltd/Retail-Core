import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { UsersNav } from "@/components/users/UserBits";
import { PermissionMatrix } from "@/components/users/PermissionMatrix";
import { NoPermission } from "@/components/users/NoPermission";
import { getRoles, getUsers } from "@/lib/user-data";
import { can } from "@/lib/users";
import { mockUser } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Roles & permissions" };

async function RolesPageContent() {
  const [roles, users] = await Promise.all([getRoles(), getUsers()]);
  const userCounts: Record<string, number> = {};
  for (const u of users) userCounts[u.roleId] = (userCounts[u.roleId] ?? 0) + 1;
  const canManage = can(mockUser, "roles.manage");

  return (
    <>
      <PageHeader eyebrow="Administration & Security" title="Users & roles" />
      <UsersNav current="roles" />
      {canManage || can(mockUser, "users.manage") ? (
        <PermissionMatrix roles={roles} userCounts={userCounts} canManage={canManage} />
      ) : (
        <NoPermission what="see roles" />
      )}
    </>
  );
}

export default function RolesPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <RolesPageContent />
    </Suspense>
  );
}
