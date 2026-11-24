import { FormPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PromotionNav } from "@/components/promotions/PromotionNav";
import { PromotionForm } from "@/components/promotions/PromotionForm";
import { getPromotions } from "@/lib/promotions/data";
import { getProducts } from "@/lib/stock/data";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Create promotion" };

async function CreatePromotionPageContent() {
  const [promotions, products] = await Promise.all([getPromotions(), getProducts()]);
  // Replace with fetches to /api/businesses/, /api/shops/, /api/me/
  const [businesses, shops, user] = [mockBusinesses, mockShops, mockUser];

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href="/promotions" className="text-[13px] font-medium text-brand no-underline hover:underline">
          ← Back to promotions
        </Link>
        <h1 className="m-0 text-[28px] font-bold">Create promotion</h1>
      </header>
      <PromotionNav />
      <PromotionForm businesses={businesses} shops={shops} products={products} promotions={promotions} currentUser={user} />
    </>
  );
}

export default function CreatePromotionPage() {
  return (
    <Suspense fallback={<FormPageSkeleton label="Loading" />}>
      <CreatePromotionPageContent />
    </Suspense>
  );
}
