import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardHeader } from "@/components";
import { formatDate } from "@/lib/utils";
import { wasteMethodLabel, type ShopWaste } from "@/lib/shops";

/**
 * Shop details page: waste management method and collection details. Plain markup (server-safe).
 * `nextPickup` is the shop's next scheduled pick-up in Property › Waste collection, which wins over the saved date.
 */
export function ShopWasteCard({ waste, nextPickup, editHref }: { waste?: ShopWaste; nextPickup?: string; editHref: string }) {
  const next = nextPickup ?? waste?.nextCollection;
  return (
    <Card>
      <CardHeader
        title="Waste management"
        action={
          <Link href="/property/waste" className="text-sm font-medium text-brand no-underline hover:underline">
            Waste collection
          </Link>
        }
      />
      {!waste && !next ? (
        <p className="m-0 text-sm text-muted">
          Not set up yet.{" "}
          <Link href={editHref} className="font-medium text-brand no-underline hover:underline">
            Edit
          </Link>
        </p>
      ) : (
        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
          {waste?.method && <Row label="Method">{wasteMethodLabel(waste.method)}</Row>}
          {waste?.provider && <Row label="Provider">{waste.provider}</Row>}
          {waste?.frequency && <Row label="Frequency">{waste.frequency}</Row>}
          {next && <Row label="Next collection">{formatDate(next)}</Row>}
          {waste?.storageLocation && <Row label="Storage">{waste.storageLocation}</Row>}
          {waste?.notes && (
            <Row label="Notes">
              <span className="whitespace-pre-line">{waste.notes}</span>
            </Row>
          )}
        </dl>
      )}
    </Card>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="m-0">{children}</dd>
    </>
  );
}
