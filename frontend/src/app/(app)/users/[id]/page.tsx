import { DetailPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AuditActionBadge, ChangeSummary, Detail, UserStatusBadge } from "@/components/users/UserBits";
import { DeleteUserButton, ResetPasswordPanel } from "@/components/users/UserActions";
import { getAuditLog, getRoles, getUser, getUsers } from "@/lib/users/data";
import { PERMISSIONS, can, deleteBlocker, rolePermissions } from "@/lib/users";
import { formatDateTime } from "@/lib/stock";
import { mockUser } from "@/lib/mock/data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = await getUser((await params).id);
  return { title: user ? user.fullName : "User" };
}

async function UserPageContent({ params }: Props) {
  const { id } = await params;
  const [user, users, roles, log] = await Promise.all([getUser(id), getUsers(), getRoles(), getAuditLog()]);
  if (!user) notFound();

  const role = roles.find((r) => r.id === user.roleId);
  const granted = rolePermissions(role);
  const canManage = can(mockUser, "users.manage");
  const activity = log.filter((e) => e.userId === user.id || e.recordId === user.id).slice(0, 10);
  return (
    <>
      <PageHeader
        eyebrow={`Users & roles · ${user.id}`}
        title={user.fullName}
        actions={
          canManage ? (
            <div className="flex gap-2.5">
              <DeleteUserButton
                id={user.id}
                name={user.fullName}
                blocker={deleteBlocker(user, mockUser.id, users)}
                variant="button"
              />
              <Button href={`/users/${user.id}/edit`}>Edit user</Button>
            </div>
          ) : undefined
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Account" action={<UserStatusBadge status={user.status} />} />
          <dl className="m-0 grid gap-4 sm:grid-cols-2">
            <Detail label="Username">{user.username}</Detail>
            <Detail label="Email">{user.email}</Detail>
            <Detail label="Phone">{user.phone}</Detail>
            <Detail label="Last login">{user.lastLogin ? formatDateTime(user.lastLogin) : "Never"}</Detail>
            <Detail label="Created">{formatDateTime(user.createdAt)}</Detail>
            <Detail label="Password">
              {user.mustChangePassword ? (
                <span className="text-amber-700">Temporary — must change at next sign-in</span>
              ) : (
                "Set by the user"
              )}
            </Detail>
          </dl>
        </Card>

        <Card>
          <CardHeader
            title="Role & access"
            action={
              <Link href="/users/roles" className="text-sm font-medium text-brand">
                Roles & permissions
              </Link>
            }
          />
          <dl className="m-0 grid gap-4 sm:grid-cols-2">
            <Detail label="Role">
              <span className="font-semibold">{role?.name ?? "—"}</span>
              {role && <span className="block text-xs text-muted">{role.description}</span>}
            </Detail>
            <Detail label="Business / shop access">
              {user.access.scope === "all" ? "All businesses and shops" : `Selected ${user.access.scope}`}
              {user.access.scope !== "all" && (
                <span className="block text-xs text-muted">
                  {Object.entries(user.access)
                    .filter(([key]) => key !== "scope")
                    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
                    .join(" · ")}
                </span>
              )}
            </Detail>
          </dl>
          <div>
            <p className="m-0 mb-2 text-xs font-medium text-muted">
              Permissions ({granted.length} of {PERMISSIONS.length})
            </p>
            <ul className="m-0 grid list-none gap-x-4 gap-y-1 p-0 text-[13px] sm:grid-cols-2">
              {PERMISSIONS.map((p) => (
                <li key={p.key} className={granted.includes(p.key) ? "text-gray-900" : "text-gray-400"}>
                  {granted.includes(p.key) ? "✓" : "–"} {p.label}
                </li>
              ))}
            </ul>
          </div>
        </Card>

        {canManage && (
          <Card>
            <CardHeader
              title="Password"
              description="Passwords are stored securely hashed and can't be viewed. Set a temporary one if the user forgot theirs."
            />
            <ResetPasswordPanel id={user.id} username={user.username} />
          </Card>
        )}

        <Card>
          <CardHeader
            title="Recent activity"
            description="Actions by this user and changes to this account"
            action={
              can(mockUser, "audit.view") ? (
                <Link href="/users/audit" className="text-sm font-medium text-brand">
                  Full audit log
                </Link>
              ) : undefined
            }
          />
          {activity.length === 0 ? (
            <p className="m-0 text-sm text-muted">Nothing recorded yet.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {activity.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-start gap-3 border-t border-gray-100 py-2.5 text-[13px] first:border-t-0"
                >
                  <span className="w-[140px] shrink-0 text-muted">{formatDateTime(e.at)}</span>
                  <AuditActionBadge action={e.action} />
                  <span className="min-w-0 flex-1">
                    <Link
                      href={`/users/audit/${e.id}`}
                      className="font-medium text-gray-900 no-underline hover:underline"
                    >
                      {e.module}
                      {e.recordId ? ` · ${e.recordId}` : ""}
                    </Link>
                    {e.userId !== user.id && <span className="text-muted"> by {e.userName}</span>}
                    <span className="mt-0.5 block">
                      <ChangeSummary entry={e} limit={2} />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function UserPage({ params }: Props) {
  return (
    <Suspense fallback={<DetailPageSkeleton label="Loading" />}>
      <UserPageContent params={params} />
    </Suspense>
  );
}
