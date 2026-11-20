import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { NoPermission } from "@/components/users/NoPermission";
import { getSettings } from "@/lib/settings/data";
import { getAuditLog } from "@/lib/users/data";
import { can } from "@/lib/users";
import { SETTINGS_TABS, type SettingsTab } from "@/lib/settings";
import { formatDateTime } from "@/lib/stock";
import { mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Settings" };

async function SettingsPageContent({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const initialTab = SETTINGS_TABS.find((t) => t.id === tab)?.id ?? ("business" as SettingsTab);
  const canEdit = can(mockUser, "settings.manage");
  // Admins who manage users may look at the settings, but only "Manage System Settings" can change them.
  if (!canEdit && !can(mockUser, "users.manage")) return <NoPermission what="see system settings" />;

  const [settings, log] = await Promise.all([getSettings(), getAuditLog()]);
  const last = log.find((e) => e.module === "Settings");

  return (
    <>
      <PageHeader title="Settings" back={{ href: "/dashboard", label: "Back to dashboard" }} />
      {last && (
        <p className="m-0 -mt-3 text-[13px] text-muted">
          Last changed {formatDateTime(last.at)} by {last.userName}
          {can(mockUser, "audit.view") && (
            <>
              {" · "}
              <Link href={`/users/audit/${last.id}`} className="text-brand">
                See what changed
              </Link>
            </>
          )}
        </p>
      )}
      <SettingsForm settings={settings} canEdit={canEdit} initialTab={initialTab} />
    </>
  );
}

export default function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <SettingsPageContent searchParams={searchParams} />
    </Suspense>
  );
}
