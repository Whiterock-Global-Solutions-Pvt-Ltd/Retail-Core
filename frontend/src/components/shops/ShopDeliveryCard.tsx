import Link from "next/link";
import type { ReactNode } from "react";
import { Bike, Truck } from "lucide-react";
import { Card, CardHeader } from "@/components";
import { formatDays, formatTime, platformLabel, type ShopDelivery } from "@/lib/shops";

/** Shop details page: customer delivery platforms and supplier delivery rules. Plain markup (server-safe). */
export function ShopDeliveryCard({ delivery, editHref }: { delivery?: ShopDelivery; editHref: string }) {
  const hasSupplierInfo =
    !!delivery &&
    (delivery.supplierDays.length > 0 ||
      !!delivery.receiveFrom ||
      !!delivery.receiveTo ||
      !!delivery.receivingContact ||
      !!delivery.receivingPhone ||
      !!delivery.instructions);

  return (
    <Card>
      <CardHeader title="Delivery" />
      <div className="grid gap-5 md:grid-cols-2">
        {/* Shop → customers */}
        <section className="flex flex-col gap-2.5">
          <SubHeading icon={<Bike className="size-4" />} title="Customer delivery" />
          {!delivery?.customerDelivery ? (
            <NotSet text="This shop doesn't deliver to customers." editHref={editHref} />
          ) : (
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
              {delivery.platforms.map((p) => (
                <li key={p.platform} className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg border border-line/70 px-3 py-2 text-sm">
                  <span className="font-medium">{platformLabel(p)}</span>
                  {p.storeId &&
                    (/^https?:\/\//i.test(p.storeId) ? (
                      <a href={p.storeId} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-xs text-brand hover:underline">
                        Open store page
                      </a>
                    ) : (
                      <span className="text-xs text-muted">Store ID {p.storeId}</span>
                    ))}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Suppliers → shop */}
        <section className="flex flex-col gap-2.5">
          <SubHeading icon={<Truck className="size-4" />} title="Supplier deliveries" />
          {!hasSupplierInfo ? (
            <NotSet text="No delivery days or receiving details yet." editHref={editHref} />
          ) : (
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
              <Row label="Days">{delivery.supplierDays.length ? formatDays(delivery.supplierDays) : "Any day"}</Row>
              {(delivery.receiveFrom || delivery.receiveTo) && (
                <Row label="Receiving">
                  {delivery.receiveFrom ? formatTime(delivery.receiveFrom) : "Any time"} – {delivery.receiveTo ? formatTime(delivery.receiveTo) : "close"}
                </Row>
              )}
              {(delivery.receivingContact || delivery.receivingPhone) && (
                <Row label="Contact">
                  {delivery.receivingContact}
                  {delivery.receivingContact && delivery.receivingPhone && " · "}
                  {delivery.receivingPhone && (
                    <a href={`tel:${delivery.receivingPhone.replace(/\s/g, "")}`} className="text-brand hover:underline">
                      {delivery.receivingPhone}
                    </a>
                  )}
                </Row>
              )}
              {delivery.instructions && (
                <Row label="Notes">
                  <span className="whitespace-pre-line">{delivery.instructions}</span>
                </Row>
              )}
            </dl>
          )}
        </section>
      </div>
    </Card>
  );
}

function SubHeading({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <h3 className="m-0 flex items-center gap-2 text-sm font-semibold">
      <span className="flex size-7 items-center justify-center rounded-lg bg-brand-soft text-brand" aria-hidden="true">
        {icon}
      </span>
      {title}
    </h3>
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

function NotSet({ text, editHref }: { text: string; editHref: string }) {
  return (
    <p className="m-0 text-sm text-muted">
      {text}{" "}
      <Link href={editHref} className="font-medium text-brand no-underline hover:underline">
        Edit
      </Link>
    </p>
  );
}
