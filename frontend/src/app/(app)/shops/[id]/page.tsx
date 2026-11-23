import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileText, Pencil } from "lucide-react";
import { Button, Card, CardHeader, KeyValueList, PageHeader, StatusBadge, TwoColumn } from "@/components";
import { formatDate } from "@/lib/utils";
import { ShopPageSkeleton } from "../../../../components/shops/ShopPageSkeleton";
import { DAY_NAMES, WEEK_DAYS, formatDays, formatTime } from "@/lib/shops";
import { getShop } from "@/lib/shops/data";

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

  const hours = `${formatTime(shop.openingTime)} – ${formatTime(shop.closingTime)}`;

  return (
    <>
      <PageHeader
        title={shop.name}
        actions={
          <Button href={`/shops/${shop.id}/edit`} icon={<Pencil className="size-4" aria-hidden="true" />}>
            Edit shop
          </Button>
        }
      />

      <TwoColumn
        main={
          <>
            <KeyValueList
              title="Shop details"
              items={[
                { label: "Business / Shop name", value: shop.name },
                { label: "Status", value: <StatusBadge status={shop.status} /> },
                { label: "Branch manager", value: shop.manager },
                {
                  label: "Contact number",
                  value: (
                    <a href={`tel:${shop.phone.replace(/\s/g, "")}`} className="text-brand hover:underline">
                      {shop.phone}
                    </a>
                  ),
                },
                {
                  label: "Email address",
                  value: shop.email ? (
                    <a href={`mailto:${shop.email}`} className="text-brand hover:underline">
                      {shop.email}
                    </a>
                  ) : (
                    "—"
                  ),
                },
                { label: "Address", value: shop.address || "—" },
                { label: "Shop opening date", value: shop.openingDate ? formatDate(shop.openingDate) : "—" },
              ]}
            />

            <Card>
              <CardHeader title="Opening hours" description={`${formatDays(shop.workingDays)} · ${hours}`} />
              <ul className="divide-y divide-line">
                {WEEK_DAYS.map((d) => {
                  const working = shop.workingDays.includes(d);
                  return (
                    <li key={d} className="flex justify-between py-2.5 text-sm">
                      <span className="font-medium">{DAY_NAMES[d]}</span>
                      <span className={working ? "text-ink" : "text-muted"}>{working ? hours : "Closed"}</span>
                    </li>
                  );
                })}
              </ul>
            </Card>

            {(shop.documentNames?.length ?? 0) > 0 && (
              <Card>
                <CardHeader title="Documents" />
                <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                  {shop.documentNames!.map((n) => (
                    <li key={n} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                      <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate font-medium">{n}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {shop.notes && (
              <Card>
                <CardHeader title="Notes" />
                <p className="whitespace-pre-line text-sm">{shop.notes}</p>
              </Card>
            )}
          </>
        }
        aside={
          <KeyValueList
            title="Record info"
            items={[
              { label: "Shop ID", value: shop.id },
              { label: "Created date", value: formatDate(shop.createdAt) },
              { label: "Created by", value: shop.createdBy },
            ]}
          />
        }
      />
    </>
  );
}