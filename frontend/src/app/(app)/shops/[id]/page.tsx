import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, Hash, Mail, MapPin, Pencil, Phone, Store, UserRound } from "lucide-react";
import { Button, Can, Card, CardHeader, KeyValueList, StatusBadge, TwoColumn } from "@/components";
import { buttonClasses } from "@/components/ui/Button";
import { DetailGrid } from "@/components/ui/DetailGrid";
import { DocumentPanel } from "@/components/documents/DocumentPanel";
import { cn, formatDate } from "@/lib/utils";
import { ShopPageSkeleton } from "@/components/shops/ShopPageSkeleton";
import { ShopDeliveryCard } from "@/components/shops/ShopDeliveryCard";
import { ShopWasteCard } from "@/components/shops/ShopWasteCard";
import { DAY_NAMES, WEEK_DAYS, formatDays, formatTime } from "@/lib/shops";
import { getShop } from "@/lib/shops/data";
import { getWasteCollections } from "@/lib/property/data";
import { todayLocal } from "@/lib/utils/dates";
import { CURRENCIES, currencyOf } from "@/lib/currency";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const shop = await getShop(id);
  return { title: shop ? shop.name : "Shop not found" };
}

/**
 * `params` is only known when the request comes in, so the part that reads it
 * sits inside <Suspense>. The fallback shows while the shop is loading.
 */
export default function ShopDetailsPage({ params }: Props) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <ShopDetails params={params} />
    </Suspense>
  );
}

async function ShopDetails({ params }: Props) {
  const { id } = await params;
  const shop = await getShop(id);
  if (!shop) notFound();

  // Next pick-up booked for this shop in Property › Waste collection (connected to the shop's waste details)
  const today = todayLocal();
  const nextPickup = (await getWasteCollections())
    .filter((w) => w.shopId === shop.id && w.status === "Scheduled" && w.date >= today)
    .map((w) => w.date)
    .sort()[0];

  const hours = `${formatTime(shop.openingTime)} – ${formatTime(shop.closingTime)}`;
  const tel = `tel:${shop.phone.replace(/\s/g, "")}`;
  const fullAddress = [shop.address, shop.postalCode].filter(Boolean).join(", ");

  return (
    <>
      {/* Summary header: who / what / quick actions */}
      <section className="relative animate-fade-in overflow-hidden rounded-xl border border-line/70 bg-surface px-5 py-4 shadow-card">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand via-brand-5 to-brand-2" />
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-sidebar-2 text-white shadow-md shadow-brand/20">
            <Store className="size-6" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="m-0 text-2xl font-bold tracking-tight">{shop.name}</h1>
              <StatusBadge status={shop.status} />
            </div>
            <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1">
                <Hash className="size-3.5" aria-hidden="true" />
                {shop.id}
              </span>
              {fullAddress && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {fullAddress}
                </span>
              )}
              {shop.openingDate && (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  Opened {formatDate(shop.openingDate)}
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={tel} className={buttonClasses("secondary", "md")}>
              <Phone className="size-4" aria-hidden="true" />
              Call
            </a>
            {shop.email && (
              <a href={`mailto:${shop.email}`} className={buttonClasses("secondary", "md")}>
                <Mail className="size-4" aria-hidden="true" />
                Email
              </a>
            )}
            <Can area="shops" action="edit">
            <Button href={`/shops/${shop.id}/edit`} icon={<Pencil className="size-4" aria-hidden="true" />}>
              Edit shop
            </Button>
            </Can>
          </div>
        </div>
      </section>

      <TwoColumn
        main={
          <>
            <Card>
              <CardHeader title="Shop details" />
              <DetailGrid
                items={[
                  { label: "Branch manager", value: shop.manager || "—", icon: <UserRound className="size-4" /> },
                  {
                    label: shop.otherPhones?.length ? "Contact numbers" : "Contact number",
                    value: (
                      <span className="flex flex-col gap-0.5">
                        {[shop.phone, ...(shop.otherPhones ?? [])].map((p) => (
                          <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="text-brand hover:underline">
                            {p}
                          </a>
                        ))}
                      </span>
                    ),
                    icon: <Phone className="size-4" />,
                  },
                  {
                    label: "Email address",
                    value: shop.email ? (
                      <a href={`mailto:${shop.email}`} className="text-brand hover:underline">
                        {shop.email}
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    ),
                    icon: <Mail className="size-4" />,
                  },
                  {
                    label: "Shop opening date",
                    value: shop.openingDate ? formatDate(shop.openingDate) : <span className="text-muted">—</span>,
                    icon: <CalendarDays className="size-4" />,
                  },
                  {
                    label: "Address",
                    value: fullAddress || <span className="text-muted">—</span>,
                    icon: <MapPin className="size-4" />,
                    wide: true,
                  },
                ]}
              />
            </Card>

            <Card>
              <CardHeader title="Opening hours" action={<span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">{formatDays(shop.workingDays)}</span>} />
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand" aria-hidden="true">
                    <Clock className="size-[18px]" />
                  </span>
                  <div>
                    <p className="m-0 text-[11px] font-medium uppercase tracking-wide text-muted">Hours</p>
                    <p className="m-0 text-base font-semibold tabular-nums">{hours}</p>
                  </div>
                </div>
                {/* One chip per day: open days highlighted, closed days greyed */}
                <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Working days">
                  {WEEK_DAYS.map((d) => {
                    const open = shop.workingDays.includes(d);
                    return (
                      <li
                        key={d}
                        title={`${DAY_NAMES[d]}: ${open ? hours : "Closed"}`}
                        className={cn(
                          "flex w-12 flex-col items-center rounded-lg border px-1 py-1 text-center leading-tight",
                          open ? "border-brand/20 bg-brand-soft text-brand" : "border-line bg-gray-50 text-muted",
                        )}
                      >
                        <span className="text-sm font-semibold">{d}</span>
                        <span className="text-[10px] font-medium uppercase tracking-wide">{open ? "Open" : "Closed"}</span>
                        <span className="sr-only">{DAY_NAMES[d]}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Card>

            <ShopDeliveryCard delivery={shop.delivery} editHref={`/shops/${shop.id}/edit`} />

            <ShopWasteCard waste={shop.waste} nextPickup={nextPickup} editHref={`/shops/${shop.id}/edit`} />
          </>
        }
        aside={
          <>
            <KeyValueList
              title="Record info"
              items={[
                { label: "Shop ID", value: shop.id },
                { label: "Created date", value: formatDate(shop.createdAt) },
                { label: "Created by", value: shop.createdBy },
                { label: "Currency", value: CURRENCIES.find((c) => c.code === currencyOf(shop))?.label ?? currencyOf(shop) },
              ]}
            />

            <Card>
              <CardHeader
                title="Documents"
                action={
                  shop.documents?.length ? (
                    <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                      {shop.documents.length} file{shop.documents.length === 1 ? "" : "s"}
                    </span>
                  ) : undefined
                }
              />
              <DocumentPanel
                owner="shop"
                ownerId={shop.id}
                documents={(shop.documents ?? []).map((d) => ({ name: d.name, type: d.type }))}
                emptyHint="Registration, lease, licences and similar files."
                uploadType="Other"
              />
            </Card>

            {shop.notes && (
              <Card>
                <CardHeader title="Notes" />
                <p className="m-0 whitespace-pre-line text-sm">{shop.notes}</p>
              </Card>
            )}
          </>
        }
      />
    </>
  );
}
