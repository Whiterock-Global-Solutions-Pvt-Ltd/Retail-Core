import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { UsersNav } from "@/components/users/UserBits";
import { AuditTable } from "@/components/users/AuditTable";
import { NoPermission } from "@/components/users/NoPermission";
import { getAuditLog } from "@/lib/user-data";
import { can } from "@/lib/users";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Audit logs" };

async function AuditPageContent() {
  const allowed = can(mockUser, "audit.view");
  return (
    <>
      <PageHeader eyebrow="Administration & Security" title="Users & roles" />
      <UsersNav current="audit" />
      {allowed ? (
        <AuditTable entries={await getAuditLog()} businesses={mockBusinesses} shops={mockShops} />
      ) : (
        <NoPermission what="see audit logs" />
      )}
    </>
  );
}

export default function AuditPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <AuditPageContent />
    </Suspense>
  );
}
