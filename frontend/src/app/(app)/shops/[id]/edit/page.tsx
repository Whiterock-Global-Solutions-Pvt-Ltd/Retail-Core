import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components";
import { getShop } from "@/lib/shops";
import { ShopForm } from "../../ShopForm";
import { ShopPageSkeleton } from "../../ShopPageSkeleton";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const shop = await getShop(id);
  return { title: shop ? `Edit ${shop.name}` : "Shop not found" };
}

export default function EditShopPage({ params }: Props) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <EditShop params={params} />
    </Suspense>
  );
}

async function EditShop({ params }: Props) {
  const { id } = await params;
  const shop = await getShop(id);
  if (!shop) notFound();

  return (
    <>
      <PageHeader title={`Edit ${shop.name}`} back={{ href: `/shops/${shop.id}`, label: "Back to shop details" }} />
      <ShopForm shop={shop} />
    </>
  );
}