import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DailySalesForm } from "@/components/sales/DailySalesForm";
import { getSalesRecord, getSalesRecords } from "@/lib/sales-data";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Edit daily sales" };

type Props = { params: Promise<{ id: string }> };

export default function EditSalesRecordPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading sales record…</p>}>
      <EditSalesRecord params={params} />
    </Suspense>
  );
}

async function EditSalesRecord({ params }: Props) {
  const { id } = await params;
  const [record, existing] = await Promise.all([getSalesRecord(id), getSalesRecords()]);
  if (!record) notFound();

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href={`/sales/${record.id}`} className="text-[13px] font-medium text-brand no-underline hover:underline">
          ← Back to {record.id}
        </Link>
        <h1 className="m-0 text-[28px] font-bold">Edit daily sales</h1>
      </header>

      {record.status === "Approved" ? (
        <Card>
          <p className="m-0 text-sm text-gray-700">
            {record.id} is approved, so it can&apos;t be edited. Corrections are made as adjustments with a reason and
            kept in the history.
          </p>
          <div className="mt-4">
            <Button href={`/sales/${record.id}`} variant="secondary">
              View record
            </Button>
          </div>
        </Card>
      ) : (
        // TODO: replace mock businesses/shops/user with fetches to /api/businesses/, /api/shops/, /api/me/
        <DailySalesForm
          businesses={mockBusinesses}
          shops={mockShops}
          existingRecords={existing}
          currentUser={mockUser.fullName}
          record={record}
        />
      )}
    </>
  );
}
