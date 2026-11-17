import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { PromotionNav } from "@/components/promotions/PromotionNav";
import { PromotionTable } from "@/components/promotions/PromotionTable";
import { getPromotions } from "@/lib/promotion-data";
import { getProducts } from "@/lib/stock-data";
import { productsInPromotion, promotionStatus } from "@/lib/promotions";
import { formatQty, todayLocal } from "@/lib/stock";
import { getScope } from "@/lib/scope-server";
import { scopeBusinesses, scopeByShop, scopePromotions, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Offers & promotions" };

async function PromotionsPageContent() {
  const [allPromotions, allProducts, scope] = await Promise.all([getPromotions(), getProducts(), getScope()]);
  const promotions = scopePromotions(allPromotions, scope, mockShops);
  const products = scopeByShop(allProducts, scope, mockShops);
  // Replace with fetches to /api/businesses/ and /api/shops/
  const [businesses, shops] = [scopeBusinesses(mockBusinesses, scope), scopeShops(mockShops, scope)];

  const today = todayLocal();
  const active = promotions.filter((p) => promotionStatus(p, today) === "Active");
  const upcoming = promotions.filter((p) => promotionStatus(p, today) === "Upcoming").length;
  const onPromotion = new Set(active.flatMap((p) => productsInPromotion(p, products).map((prod) => prod.id))).size;

  return (
    <>
      <PageHeader
        eyebrow="Offers & Promotions"
        title="Offers & promotions"
        actions={<Button href="/promotions/new">Create promotion</Button>}
      />
      <PromotionNav />

      <StatGrid min={200}>
        <StatCard label="Total promotions" value={formatQty(promotions.length)} />
        <StatCard label="Active" value={formatQty(active.length)} tone="success" hint="Running today" />
        <StatCard label="Upcoming" value={formatQty(upcoming)} hint="Scheduled to start" />
        <StatCard label="Products under promotion" value={formatQty(onPromotion)} hint="In active promotions" />
      </StatGrid>

      <PromotionTable promotions={promotions} businesses={businesses} shops={shops} />
    </>
  );
}

export default function PromotionsPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <PromotionsPageContent />
    </Suspense>
  );
}
