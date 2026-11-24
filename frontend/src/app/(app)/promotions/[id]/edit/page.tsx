import { FormPageSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PromotionNav } from "@/components/promotions/PromotionNav";
import { PromotionForm } from "@/components/promotions/PromotionForm";
import { getPromotion, getPromotions } from "@/lib/promotions/data";
import { getProducts } from "@/lib/stock/data";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Edit ${id}` };
}

async function EditPromotionPageContent({ params }: Props) {
  const { id } = await params;
  const [promotion, promotions, products] = await Promise.all([getPromotion(id), getPromotions(), getProducts()]);
  if (!promotion) notFound();

  // Replace with fetches to /api/businesses/, /api/shops/, /api/me/
  const [businesses, shops, user] = [mockBusinesses, mockShops, mockUser];

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href={`/promotions/${promotion.id}`} className="text-[13px] font-medium text-brand no-underline hover:underline">
          ← Back to {promotion.name}
        </Link>
        <h1 className="m-0 text-[28px] font-bold">Edit promotion</h1>
      </header>
      <PromotionNav />
      <PromotionForm
        businesses={businesses}
        shops={shops}
        products={products}
        promotions={promotions}
        currentUser={user}
        promotion={promotion}
      />
    </>
  );
}

export default function EditPromotionPage({ params }: Props) {
  return (
    <Suspense fallback={<FormPageSkeleton label="Loading" />}>
      <EditPromotionPageContent params={params} />
    </Suspense>
  );
}
