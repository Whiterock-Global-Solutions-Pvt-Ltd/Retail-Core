import { DetailPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { AuditActionBadge, Detail } from "@/components/users/UserBits";
import { NoPermission } from "@/components/users/NoPermission";
import { getAuditEntry } from "@/lib/users/data";
import { can } from "@/lib/users";
import { formatDateTime } from "@/lib/stock";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";
import type { AuditEntry } from "@/types/users";

type Props = { params: Promise<{ id: string }> };

function itemLabel(items: readonly unknown[], id: string): string {
  const item = items.find((value) => (value as { id?: string }).id === id) as
    | { name?: string; label?: string }
    | undefined;
  return item?.name ?? item?.label ?? id;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Audit ${(await params).id}` };
}

/** Where the changed record lives, so you can open it from the log. */
function recordHref(e: AuditEntry): string | null {
  if (!e.recordId || e.action === "Delete") return null;
  const id = e.recordId;
  if (id.startsWith("USR-")) return `/users/${id}`;
  if (id.startsWith("SR-")) return `/sales/${id}`;
  if (id.startsWith("DR-")) return `/sales/daily-reports/${id}`;
  if (id.startsWith("PRM-")) return `/promotions/${id}`;
  if (e.module === "Roles") return "/users/roles";
  return null;
}

async function AuditEntryPageContent({ params }: Props) {
  const { id } = await params;
  if (!can(mockUser, "audit.view")) return <NoPermission what="see audit logs" />;
  const entry = await getAuditEntry(id);
  if (!entry) notFound();

  const href = recordHref(entry);

  return (
    <>
      <PageHeader eyebrow="Audit logs" title={entry.id} />

      <div className="grid max-w-4xl gap-5">
        <Card>
          <CardHeader title="What happened" action={<AuditActionBadge action={entry.action} />} />
          <dl className="m-0 grid gap-4 sm:grid-cols-3">
            <Detail label="Date & time">{formatDateTime(entry.at)}</Detail>
            <Detail label="User">
              <Link href={`/users/${entry.userId}`} className="text-brand">
                {entry.userName}
              </Link>
            </Detail>
            <Detail label="IP address">{entry.ip}</Detail>
            <Detail label="Module">{entry.module}</Detail>
            <Detail label="Record">
              {entry.recordId ? (
                href ? (
                  <Link href={href} className="text-brand">
                    {entry.recordId}
                  </Link>
                ) : (
                  entry.recordId
                )
              ) : (
                "—"
              )}
            </Detail>
            <Detail label="Business / Shop">
              {entry.shopId
                ? itemLabel(mockShops, entry.shopId)
                : entry.businessId
                  ? itemLabel(mockBusinesses, entry.businessId)
                  : "All"}
            </Detail>
          </dl>
          {entry.summary && <p className="m-0 border-t border-line pt-3 text-sm">{entry.summary}</p>}
        </Card>

        {entry.changes.length > 0 && (
          <Card>
            <CardHeader
              title="Changes"
              description={`${entry.changes.length} field${entry.changes.length === 1 ? "" : "s"} changed`}
            />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Field
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Previous
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      New
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entry.changes.map((c) => (
                    <tr key={c.field} className="border-t border-gray-100">
                      <th scope="row" className="px-3.5 py-2.5 text-left font-medium">
                        {c.field}
                      </th>
                      <td className="px-3.5 py-2.5 text-red-700">{c.from || "—"}</td>
                      <td className="px-3.5 py-2.5 text-green-700">{c.to || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        <p className="m-0 text-xs text-muted">
          Audit logs are read-only and cannot be edited or deleted.{" "}
          <Link href="/users/audit" className="text-brand">
            Back to audit logs
          </Link>
        </p>
      </div>
    </>
  );
}

export default function AuditEntryPage({ params }: Props) {
  return (
    <Suspense fallback={<DetailPageSkeleton label="Loading" />}>
      <AuditEntryPageContent params={params} />
    </Suspense>
  );
}
