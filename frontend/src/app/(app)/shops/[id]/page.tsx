import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopPageSkeleton } from "@/components/shops/ShopPageSkeleton";
import { ShopDetailsForm } from "@/components/shops/ShopDetailsForm";
import { getShop } from "@/lib/shops/data";
import { getSuppliers } from "@/lib/suppliers/data";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const shop = await getShop(id);
  return { title: shop ? shop.name : "Shop not found" };
}

/**
 * `params` is only known when the request comes in, so the part that reads it
 * sits inside <Suspense>. The fallback shows while the shop is loading.
 */
export default function ShopDetailsPage(props: Props) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <ShopDetails {...props} />
    </Suspense>
  );
}

/** Details look like the Add shop form (fields locked); "Edit shop" unlocks them on the same page. */
async function ShopDetails({ params, searchParams }: Props) {
  const [{ id }, { edit }] = await Promise.all([params, searchParams]);
  const [shop, suppliers] = await Promise.all([getShop(id), getSuppliers()]);
  if (!shop) notFound();

  // Only the fields the Suppliers card shows (no bank details sent to the browser)
  const supplierSummaries = Object.fromEntries(
    suppliers.map((s) => [
      s.id,
      { name: s.name, category: s.category, contactPerson: s.contactPerson, phone: s.phone, paymentTerms: s.paymentTerms, status: s.status },
    ])
  );

  // key: a fresh form when moving between shops
  return <ShopDetailsForm key={shop.id} shop={shop} suppliers={supplierSummaries} startEditing={edit === "1"} />;
}
