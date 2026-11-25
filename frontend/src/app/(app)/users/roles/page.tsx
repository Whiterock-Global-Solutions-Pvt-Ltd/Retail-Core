import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { UsersNav } from "@/components/users/UserBits";
import { PermissionMatrix } from "@/components/users/PermissionMatrix";
import { NoPermission } from "@/components/users/NoPermission";
import { getRoles, getUsers } from "@/lib/users/data";
import { can } from "@/lib/users";
import { mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Roles & permissions" };

async function RolesPageContent() {
  const [roles, users] = await Promise.all([getRoles(), getUsers()]);
  const userCounts: Record<string, number> = {};
  for (const u of users) userCounts[u.roleId] = (userCounts[u.roleId] ?? 0) + 1;
  const canManage = can(mockUser, "users.roles.edit");

  return (
    <>
      {/* The matrix draws the tabs itself, so its Save / Add buttons can sit on the tab row */}
      {can(mockUser, "users.roles.view") ? (
        <PermissionMatrix
          roles={roles}
          userCounts={userCounts}
          canManage={canManage}
          canAdd={can(mockUser, "users.roles.add")}
          canDelete={can(mockUser, "users.roles.delete")}
        />
      ) : (
        <>
          <UsersNav current="roles" />
          <NoPermission what="see roles" />
        </>
      )}
    </>
  );
}

export default function RolesPage() {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <RolesPageContent />
    </Suspense>
  );
}
