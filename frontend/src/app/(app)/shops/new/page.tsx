import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getShops } from "@/lib/shops/data";
import { ShopForm } from "../../../../components/shops/ShopForm";
import { ShopPageSkeleton } from "../../../../components/shops/ShopPageSkeleton";

export const metadata: Metadata = { title: "Add new shop" };

export default function NewShopPage() {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <NewShop />
    </Suspense>
  );
}

/** Reads the current shop IDs at request time so the Shop ID preview uses the next free number. */
async function NewShop() {
  await connection();
  const shops = await getShops();
  return <ShopForm existingIds={shops.map((s) => s.id)} />;
}
