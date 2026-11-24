import { DetailPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { ProfileDetailsForm, PasswordForm, PreferencesForm } from "@/components/settings/ProfileForms";
import { Detail } from "@/components/users/UserBits";
import { getCurrentUser, getPreferences, getSettings } from "@/lib/settings/data";
import { getAuditLog, getRoles } from "@/lib/users/data";
import { PERMISSIONS, rolePermissions } from "@/lib/users";
import { formatDateTime } from "@/lib/stock";
import { mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "My profile" };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

async function ProfilePageContent() {
  const user = await getCurrentUser();
  if (!user) notFound();
  const [settings, prefs, roles, log] = await Promise.all([
    getSettings(),
    getPreferences(user.id),
    getRoles(),
    getAuditLog(),
  ]);

  const role = roles.find((r) => r.id === user.roleId);
  const granted = rolePermissions(role);
  const signIns = log.filter((e) => e.userId === user.id && e.action === "Login").slice(0, 5);
  const accessDescription = user.access.scope === "all" ? "All businesses and shops" : `${user.access.scope} access`;

  return (
    <>
      <PageHeader title="My profile" back={{ href: "/dashboard", label: "Back to dashboard" }} />

      <section className="flex flex-wrap items-center gap-4 rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in p-5">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-lg font-bold text-white"
        >
          {initials(user.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-lg font-semibold">{user.fullName}</p>
          <p className="m-0 text-sm text-muted">
            {role?.name ?? "—"} · {accessDescription} · {user.id}
          </p>
        </div>
        <p className="m-0 text-[13px] text-muted">
          Last sign-in: {user.lastLogin ? formatDateTime(user.lastLogin) : "—"}
        </p>
      </section>

      {user.mustChangePassword && (
        <p role="alert" className="m-0 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You&apos;re using a temporary password. Choose your own below.
        </p>
      )}

      {/* Two independent columns, so a tall card on one side doesn't leave a gap on the other. */}
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader title="Personal details" />
            <ProfileDetailsForm
              initial={{ fullName: user.fullName, email: user.email, phone: user.phone }}
              username={user.username}
            />
          </Card>

          <Card>
            <CardHeader title="Password" description="Passwords are stored securely hashed and are never shown." />
            <PasswordForm username={user.username} minLength={settings.minPasswordLength} />
          </Card>

          <Card>
            <CardHeader
              title="Recent sign-ins"
              description="If you don't recognise one, change your password and tell an admin."
            />
            {signIns.length === 0 ? (
              <p className="m-0 text-sm text-muted">No sign-ins recorded yet.</p>
            ) : (
              <table className="w-full border-collapse text-sm tabular-nums">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="py-2 font-semibold">
                      Date &amp; time
                    </th>
                    <th scope="col" className="py-2 font-semibold">
                      IP address
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {signIns.map((e) => (
                    <tr key={e.id} className="border-t border-gray-100">
                      <td className="py-2.5">{formatDateTime(e.at)}</td>
                      <td className="py-2.5 text-gray-700">{e.ip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader title="Role & access" description="Set by an admin in Users & Roles" />
            <dl className="m-0 grid gap-4 sm:grid-cols-2">
              <Detail label="Role">
                <span className="font-semibold">{role?.name ?? "—"}</span>
                {role && <span className="block text-xs text-muted">{role.description}</span>}
              </Detail>
              <Detail label="Business / shop access">
                {accessDescription}
                {user.access.scope !== "all" && (
                  <span className="block text-xs text-muted">{JSON.stringify(user.access)}</span>
                )}
              </Detail>
            </dl>
            <div>
              <p className="m-0 mb-1.5 text-xs font-medium text-muted">
                What you can do ({granted.length} of {PERMISSIONS.length})
              </p>
              <p className="m-0 text-[13px] text-gray-700">
                {granted.length
                  ? PERMISSIONS.filter((p) => granted.includes(p.key))
                      .map((p) => p.label)
                      .join(" · ")
                  : "Sign in only"}
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Email notifications" description={`Sent to ${user.email}`} />
            <PreferencesForm
              initial={prefs}
              permissions={mockUser.permissions as "*" | typeof granted}
              emailEnabled={settings.emailNotifications}
            />
          </Card>
        </div>
      </div>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<DetailPageSkeleton label="Loading" />}>
      <ProfilePageContent />
    </Suspense>
  );
}
