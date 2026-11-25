import { DetailPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PromotionNav } from "@/components/promotions/PromotionNav";
import { PromotionStatusBadge } from "@/components/promotions/PromotionBadge";
import { DeletePromotionButton, PromotionStatusButton } from "@/components/promotions/PromotionActions";
import { getPromotion } from "@/lib/promotions/data";
import { getProducts } from "@/lib/stock/data";
import {
  appliesToLabel,
  dateRangeLabel,
  discountHeadline,
  discountValueLabel,
  productScopeLabel,
  productsInPromotion,
  promotionStatus,
} from "@/lib/promotions";
import { formatDateTime, formatMoney, formatQty } from "@/lib/stock";
import { mockBusinesses, mockShops } from "@/lib/mock/data";

import { Can } from "@/components/providers/AppProvider";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const promotion = await getPromotion(id);
  return { title: promotion?.name ?? "Promotion" };
}

async function PromotionPageContent({ params }: Props) {
  const { id } = await params;
  const [promotion, products] = await Promise.all([getPromotion(id), getProducts()]);
  if (!promotion) notFound();

  // Replace with fetches to /api/businesses/ and /api/shops/
  const shops = mockShops;
  const lookup = {
    shopName: (id: string) => shops.find((shop) => shop.id === id)?.name ?? id,
    shopLabel: (id: string) => shops.find((shop) => shop.id === id)?.name ?? id,
    businessName: (id: string) => mockBusinesses.find((business) => business.id === id)?.name ?? id,
  };
  const status = promotionStatus(promotion);
  const covered = productsInPromotion(promotion, products);
  const chosen = products.filter((p) => promotion.productIds.includes(p.id));
  const { uses, discountGiven, revenue } = promotion.stats;
  const lkr = (n: number) => `LKR ${formatMoney(n).replace(/\.00$/, "")}`;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link href="/promotions" className="text-[13px] font-medium text-brand no-underline hover:underline">
            ← Back to promotions
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="m-0 text-[28px] font-bold">{promotion.name}</h1>
            <PromotionStatusBadge status={status} />
          </div>
          <p className="m-0 text-sm text-muted">
            {promotion.id} · code <span className="font-mono">{promotion.code}</span> ·{" "}
            {dateRangeLabel(promotion.startDate, promotion.endDate)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Can area="promotions.list" action="edit">
            <PromotionStatusButton id={promotion.id} status={promotion.status} />
            <Button href={`/promotions/${promotion.id}/edit`}>Edit</Button>
          </Can>
          <Can area="promotions.list" action="delete">
            <DeletePromotionButton id={promotion.id} name={promotion.name} uses={uses} variant="button" redirectTo="/promotions" />
          </Can>
        </div>
      </header>
      <PromotionNav />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Offer" />
          <div className="flex flex-col gap-1.5 rounded-xl bg-gradient-to-br from-brand-hover to-brand p-4 text-white">
            <span className="w-fit rounded-md bg-white/20 px-2 py-0.5 font-mono text-xs">Code {promotion.code}</span>
            <span className="text-2xl font-bold">{discountHeadline(promotion.type, promotion.value)}</span>
            <span className="text-[13px] text-white/90">
              {productScopeLabel(promotion)}
              {promotion.minSpend ? ` · min. spend ${lkr(promotion.minSpend)}` : ""}
            </span>
          </div>
          {promotion.description && <p className="mb-0 mt-3 text-[13px] text-gray-700">{promotion.description}</p>}
        </Card>

        <Card>
          <CardHeader title="Rules" />
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Detail label="Discount type" value={promotion.type} />
            <Detail label="Value" value={discountValueLabel(promotion.type, promotion.value)} />
            <Detail label="Minimum purchase" value={promotion.minSpend ? lkr(promotion.minSpend) : "None"} />
            <Detail label="Usage limit" value={promotion.usageLimit ? formatQty(promotion.usageLimit) : "Unlimited"} />
            <Detail label="Shops" value={appliesToLabel(promotion, shops, lookup)} />
            <Detail label="Runs" value={dateRangeLabel(promotion.startDate, promotion.endDate)} />
          </dl>
        </Card>

        <Card>
          <CardHeader title="Results so far" />
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Detail
              label="Times used"
              value={promotion.usageLimit ? `${formatQty(uses)} of ${formatQty(promotion.usageLimit)}` : formatQty(uses)}
            />
            <Detail label="Discount given" value={lkr(discountGiven)} />
            <Detail label="Sales with this offer" value={lkr(revenue)} />
            <Detail label="Discount as % of sales" value={revenue ? `${((discountGiven / revenue) * 100).toFixed(1)}%` : "—"} />
          </dl>
          {promotion.usageLimit ? (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (uses / promotion.usageLimit) * 100)}%` }} />
            </div>
          ) : null}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader
            title="Products covered"
            description={`${covered.length} active product${covered.length === 1 ? "" : "s"} in the chosen shops`}
          />
          {covered.length === 0 ? (
            <p className="m-0 text-sm text-muted">No active products match this promotion yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-sm tabular-nums">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    <th className="py-2 font-semibold">Product</th>
                    <th className="py-2 font-semibold">Shop</th>
                    <th className="py-2 text-right font-semibold">Normal price</th>
                    <th className="py-2 text-right font-semibold">With offer</th>
                  </tr>
                </thead>
                <tbody>
                  {covered.slice(0, 15).map((p) => {
                    const price =
                      promotion.type === "Percentage"
                        ? p.sellingPrice * (1 - promotion.value / 100)
                        : promotion.type === "Fixed Amount"
                          ? Math.max(0, p.sellingPrice - promotion.value)
                          : promotion.value;
                    return (
                      <tr key={p.id} className="border-t border-gray-100">
                        <td className="py-2.5">
                          <Link href={`/stock/products/${p.id}`} className="text-gray-900 no-underline hover:underline">
                            {p.name}
                          </Link>
                        </td>
                        <td className="py-2.5">{lookup.shopName(p.shopId)}</td>
                        <td className="py-2.5 text-right text-muted">{formatMoney(p.sellingPrice)}</td>
                        <td className="py-2.5 text-right font-semibold">{formatMoney(price)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {covered.length > 15 && <p className="mb-0 mt-2 text-xs text-muted">+{covered.length - 15} more</p>}
              {promotion.minSpend ? (
                <p className="mb-0 mt-2 text-xs text-muted">
                  Prices with offer apply when the bill reaches {lkr(promotion.minSpend)}.
                </p>
              ) : null}
            </div>
          )}
          {chosen.length > 0 && chosen.length !== covered.length && (
            <p className="mb-0 mt-2 text-xs text-amber-700">Some chosen products are inactive or not in the chosen shops.</p>
          )}
        </Card>

        <Card>
          <CardHeader title="Details" />
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Detail label="Created" value={`${formatDateTime(promotion.createdAt)}`} />
            <Detail label="Created by" value={promotion.createdBy} />
          </dl>
          {promotion.documentNames.length > 0 && (
            <>
              <p className="mb-1.5 mt-4 text-[13px] font-semibold">Documents</p>
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[13px] text-gray-700">
                {promotion.documentNames.map((n) => (
                  <li key={n}>📎 {n}</li>
                ))}
              </ul>
            </>
          )}
          {promotion.notes && (
            <>
              <p className="mb-1.5 mt-4 text-[13px] font-semibold">Notes</p>
              <p className="m-0 whitespace-pre-wrap text-[13px] text-gray-700">{promotion.notes}</p>
            </>
          )}
        </Card>
      </div>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 text-right font-medium">{value}</dd>
    </div>
  );
}

export default function PromotionPage({ params }: Props) {
  return (
    <Suspense fallback={<DetailPageSkeleton label="Loading" />}>
      <PromotionPageContent params={params} />
    </Suspense>
  );
}
