import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { CardField } from "@/components/ui/CardField";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { PromotionNav } from "@/components/promotions/PromotionNav";
import { PromotionStatusBadge } from "@/components/promotions/PromotionBadge";
import { EmptyRow, HeadRow, Th } from "@/components/stock/table-parts";
import { getPromotions } from "@/lib/promotions/data";
import { getScope } from "@/lib/scope/server";
import { scopePromotions } from "@/lib/scope";
import { mockShops } from "@/lib/mock/data";
import { discountValueLabel, promotionStatus } from "@/lib/promotions";
import { formatCompactLKR, formatMoney, formatQty, todayLocal } from "@/lib/stock";

export const metadata: Metadata = { title: "Promotion performance" };

/**
 * Uses, discount given and sales for each promotion.
 * The numbers come from promotion.stats — fill them from your POS / sales data in Django.
 */
async function PromotionPerformancePageContent() {
  const promotions = scopePromotions(await getPromotions(), await getScope(), mockShops);
  const today = todayLocal();
  const used = promotions.filter((p) => p.stats.uses > 0).sort((a, b) => b.stats.revenue - a.stats.revenue);

  const totals = used.reduce(
    (t, p) => ({ uses: t.uses + p.stats.uses, discount: t.discount + p.stats.discountGiven, revenue: t.revenue + p.stats.revenue }),
    { uses: 0, discount: 0, revenue: 0 },
  );
  const best = used[0]?.stats.revenue ?? 0;
  const lkr = (n: number) => `LKR ${formatMoney(n).replace(/\.00$/, "")}`;

  return (
    <>
      <PromotionNav />
      <Card>
        <CardHeader title="By promotion" description="Promotions that have been used at least once, best sellers first" />
        {/* Wide screens: compact table */}
        <div className="hidden xl:block">
          <table className="w-full border-collapse text-sm">
            <thead>
              <HeadRow>
                <Th>Promotion</Th>
                <Th right>Value</Th>
                <Th>Uses</Th>
                <Th>Sales with offer</Th>
                <Th right>Discount given</Th>
              </HeadRow>
            </thead>
            <tbody>
              {used.length === 0 ? (
                <EmptyRow colSpan={5}>No promotion has been used yet.</EmptyRow>
              ) : (
                used.map((p) => (
                  <tr key={p.id} className="border-t border-gray-100 align-top tabular-nums">
                    <td className="p-3.5">
                      <PromotionHeading id={p.id} name={p.name} code={p.code} />
                      <div className="mt-1.5">
                        <PromotionStatusBadge status={promotionStatus(p, today)} />
                      </div>
                    </td>
                    <td className="whitespace-nowrap p-3.5 text-right">{discountValueLabel(p.type, p.value)}</td>
                    <td className="p-3.5">
                      <UsesBar uses={p.stats.uses} limit={p.usageLimit} />
                    </td>
                    <td className="p-3.5">
                      <RevenueBar revenue={p.stats.revenue} best={best} label={lkr(p.stats.revenue)} />
                    </td>
                    <td className="whitespace-nowrap p-3.5 text-right">
                      <p className="m-0">{lkr(p.stats.discountGiven)}</p>
                      <p className="m-0 text-xs text-muted">{discountShare(p.stats.discountGiven, p.stats.revenue)} of sales</p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Narrower screens: one card per promotion */}
        <ul className="-mx-5 my-0 flex list-none flex-col p-0 xl:hidden">
          {used.length === 0 ? (
            <li className="p-10 text-center text-sm text-muted">No promotion has been used yet.</li>
          ) : (
            used.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 text-sm tabular-nums first:border-t-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <PromotionHeading id={p.id} name={p.name} code={p.code} />
                  </div>
                  <PromotionStatusBadge status={promotionStatus(p, today)} />
                </div>
                <CardField label="Sales with offer">
                  <RevenueBar revenue={p.stats.revenue} best={best} label={lkr(p.stats.revenue)} />
                </CardField>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                  <CardField label="Value">{discountValueLabel(p.type, p.value)}</CardField>
                  <CardField label="Uses">
                    <UsesBar uses={p.stats.uses} limit={p.usageLimit} />
                  </CardField>
                  <CardField label="Discount given">
                    {lkr(p.stats.discountGiven)}
                    <span className="block text-xs text-muted">{discountShare(p.stats.discountGiven, p.stats.revenue)} of sales</span>
                  </CardField>
                </div>
              </li>
            ))
          )}
        </ul>
        <p className="m-0 border-t border-line pt-3.5 text-[13px] text-muted">
          Figures come from bills where the promotion was applied. {promotions.length - used.length} promotion
          {promotions.length - used.length === 1 ? " hasn't" : "s haven't"} been used yet.
        </p>
      </Card>
    </>
  );
}

const discountShare = (discount: number, revenue: number) =>
  revenue ? `${((discount / revenue) * 100).toFixed(1)}%` : "—";

function PromotionHeading({ id, name, code }: { id: string; name: string; code: string }) {
  return (
    <>
      <Link href={`/promotions/${id}`} className="font-medium text-gray-900 no-underline hover:underline">
        {name}
      </Link>
      <p className="m-0 font-mono text-xs text-muted">{code}</p>
    </>
  );
}

/** "12 / 50" with a small bar when there's a usage limit. */
function UsesBar({ uses, limit }: { uses: number; limit?: number | null }) {
  return (
    <>
      <span className="font-semibold">{formatQty(uses)}</span>
      {limit ? <span className="text-muted"> / {formatQty(limit)}</span> : null}
      {limit ? (
        <div className="mt-1 h-1.5 w-full max-w-28 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (uses / limit) * 100)}%` }} />
        </div>
      ) : null}
    </>
  );
}

/** Sales amount with a bar relative to the best-selling promotion. */
function RevenueBar({ revenue, best, label }: { revenue: number; best: number; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 w-full max-w-36 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
        <div className="h-full rounded-full bg-brand" style={{ width: `${best ? (revenue / best) * 100 : 0}%` }} />
      </div>
      <span className="whitespace-nowrap font-semibold">{label}</span>
    </div>
  );
}

export default function PromotionPerformancePage() {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <PromotionPerformancePageContent />
    </Suspense>
  );
}
