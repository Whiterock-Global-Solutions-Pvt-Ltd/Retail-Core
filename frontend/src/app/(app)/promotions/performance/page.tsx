import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { PromotionNav } from "@/components/promotions/PromotionNav";
import { PromotionStatusBadge } from "@/components/promotions/PromotionBadge";
import { EmptyRow, HeadRow, Th } from "@/components/stock/table-parts";
import { getPromotions } from "@/lib/promotion-data";
import { getScope } from "@/lib/scope-server";
import { scopePromotions } from "@/lib/scope";
import { mockShops } from "@/lib/mock-data";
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
      <PageHeader eyebrow="Offers & Promotions" title="Promotion performance" />
      <PromotionNav />

      <StatGrid min={200}>
        <StatCard label="Times promotions were used" value={formatQty(totals.uses)} />
        <StatCard label="Sales with promotions" value={formatCompactLKR(totals.revenue)} />
        <StatCard label="Discount given" value={formatCompactLKR(totals.discount)} tone="warning" />
        <StatCard
          label="Discount as % of sales"
          value={totals.revenue ? `${((totals.discount / totals.revenue) * 100).toFixed(1)}%` : "—"}
          hint="Lower means cheaper promotions"
        />
      </StatGrid>

      <Card>
        <CardHeader title="By promotion" description="Promotions that have been used at least once, best sellers first" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-sm">
            <thead>
              <HeadRow>
                <Th>Promotion</Th>
                <Th>Status</Th>
                <Th right>Value</Th>
                <Th>Uses</Th>
                <Th>Sales with offer</Th>
                <Th right>Discount given</Th>
                <Th right>Discount % of sales</Th>
              </HeadRow>
            </thead>
            <tbody>
              {used.length === 0 ? (
                <EmptyRow colSpan={7}>No promotion has been used yet.</EmptyRow>
              ) : (
                used.map((p) => (
                  <tr key={p.id} className="border-t border-gray-100 tabular-nums">
                    <td className="p-3.5">
                      <Link href={`/promotions/${p.id}`} className="font-medium text-gray-900 no-underline hover:underline">
                        {p.name}
                      </Link>
                      <p className="m-0 font-mono text-xs text-muted">{p.code}</p>
                    </td>
                    <td className="p-3.5">
                      <PromotionStatusBadge status={promotionStatus(p, today)} />
                    </td>
                    <td className="whitespace-nowrap p-3.5 text-right">{discountValueLabel(p.type, p.value)}</td>
                    <td className="p-3.5">
                      <span className="font-semibold">{formatQty(p.stats.uses)}</span>
                      {p.usageLimit ? <span className="text-muted"> / {formatQty(p.usageLimit)}</span> : null}
                      {p.usageLimit ? (
                        <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
                          <div
                            className="h-full rounded-full bg-brand"
                            style={{ width: `${Math.min(100, (p.stats.uses / p.usageLimit) * 100)}%` }}
                          />
                        </div>
                      ) : null}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-36 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
                          <div
                            className="h-full rounded-full bg-brand"
                            style={{ width: `${best ? (p.stats.revenue / best) * 100 : 0}%` }}
                          />
                        </div>
                        <span className="whitespace-nowrap font-semibold">{lkr(p.stats.revenue)}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap p-3.5 text-right">{lkr(p.stats.discountGiven)}</td>
                    <td className="p-3.5 text-right">
                      {p.stats.revenue ? `${((p.stats.discountGiven / p.stats.revenue) * 100).toFixed(1)}%` : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="m-0 border-t border-line pt-3.5 text-[13px] text-muted">
          Figures come from bills where the promotion was applied. {promotions.length - used.length} promotion
          {promotions.length - used.length === 1 ? " hasn't" : "s haven't"} been used yet.
        </p>
      </Card>
    </>
  );
}

export default function PromotionPerformancePage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <PromotionPerformancePageContent />
    </Suspense>
  );
}
