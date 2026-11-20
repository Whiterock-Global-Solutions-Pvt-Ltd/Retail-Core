/**
 * Shop reads for server pages. Mock data today; replace getShops()/getShop() with real API calls later.
 */
import { mockShopRecords } from "@/lib/mock/data";
import type { ShopRecord } from "@/types/shops";

// TODO: replace with `await fetch(`${process.env.API_URL}/shops/`)`
export async function getShops(): Promise<ShopRecord[]> {
  return mockShopRecords;
}

// TODO: replace with `await fetch(`${process.env.API_URL}/shops/${id}/`)`
export async function getShop(id: string): Promise<ShopRecord | null> {
  return mockShopRecords.find((s) => s.id === id) ?? null;
}
