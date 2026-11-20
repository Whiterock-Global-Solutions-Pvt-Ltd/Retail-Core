/**
 * Data access and small helpers for the Shop Management module.
 * Mock data lives in @/lib/mock-data. Replace getShops()/getShop() with real API calls later.
 */

import { mockShopRecords, type ShopRecord } from "@/lib/mock-data";

export type { ShopRecord };
export type ShopStatus = ShopRecord["status"];

export const WEEK_DAYS: string[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const DAY_NAMES: Record<string, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

// TODO: replace with `await fetch(`${process.env.API_URL}/shops/`)`
export async function getShops(): Promise<ShopRecord[]> {
  return mockShopRecords;
}

// TODO: replace with `await fetch(`${process.env.API_URL}/shops/${id}/`)`
export async function getShop(id: string): Promise<ShopRecord | null> {
  return mockShopRecords.find((s) => s.id === id) ?? null;
}

/** "08:00" → "8:00 AM" */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** ["Mon".."Sat"] → "Mon – Sat", all seven → "Every day" */
export function formatDays(days: string[]): string {
  const sorted = WEEK_DAYS.filter((d) => days.includes(d));
  if (sorted.length === 0) return "No working days";
  if (sorted.length === 7) return "Every day";
  const idx = sorted.map((d) => WEEK_DAYS.indexOf(d));
  const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  if (consecutive && sorted.length > 2) return `${sorted[0]} – ${sorted[sorted.length - 1]}`;
  return sorted.join(", ");
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** True if the shop is active, works today, and the time is within its hours. */
export function isOpenAt(shop: ShopRecord, date: Date): boolean {
  if (shop.status !== "Active") return false;
  const today = WEEK_DAYS[(date.getDay() + 6) % 7];
  if (!shop.workingDays.includes(today)) return false;
  const now = date.getHours() * 60 + date.getMinutes();
  return now >= toMinutes(shop.openingTime) && now < toMinutes(shop.closingTime);
}
