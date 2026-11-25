import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { PromotionNav } from "@/components/promotions/PromotionNav";
import { PromotionTable } from "@/components/promotions/PromotionTable";
import { getPromotions } from "@/lib/promotions/data";
import { getProducts } from "@/lib/stock/data";
import { productsInPromotion, promotionStatus } from "@/lib/promotions";
import { formatQty, todayLocal } from "@/lib/stock";
import { getScope } from "@/lib/scope/server";
import { scopeBusinesses, scopeByShop, scopePromotions, scopeShops } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock/data";

import { Can } from "@/components/providers/AppProvider";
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
      <PromotionNav
        actions={
          <Can area="promotions.list" action="add">
            <Button href="/promotions/new">Create promotion</Button>
          </Can>
        }
      />
      <PromotionTable promotions={promotions} businesses={businesses} shops={shops} />
    </>
  ); 
}

export default function PromotionsPage() {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <PromotionsPageContent />
    </Suspense>
  );
}
