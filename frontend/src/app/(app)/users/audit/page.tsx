import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { AuditTable } from "@/components/users/AuditTable";
import { NoPermission } from "@/components/users/NoPermission";
import { getAuditLog } from "@/lib/users/data";
import { can } from "@/lib/users";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Audit logs" };

async function AuditPageContent() {
  const allowed = can(mockUser, "audit.view");
  return (
    <>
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
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <AuditPageContent />
    </Suspense>
  );
}
