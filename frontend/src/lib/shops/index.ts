/**
 * Shop Management rules and helpers (safe in the browser).
 * Reading data: @/lib/shops/data (server).
 */

import type { ShopRecord } from "@/types/shops";

export type { ShopRecord };
export type ShopStatus = ShopRecord["status"];

export const WEEK_DAYS: string[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Document types offered when uploading a shop document. */
export const SHOP_DOCUMENT_TYPES = [
  "Business registration",
  "Lease agreement",
  "Trade licence",
  "Fire safety certificate",
  "Insurance policy",
  "Utility bill",
  "Shop photo",
  "Other",
] as const;

/** Extra contact numbers a shop can have, on top of the main one. */
export const MAX_OTHER_PHONES = 4;

export const DAY_NAMES: Record<string, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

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

/** "Kandy City Mart" → "KAN", "Colombo Fresh Market" → "COL". Pads short names with X. */
export function shopNamePrefix(name: string): string {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "");
  return (letters.slice(0, 3) || "SHP").padEnd(3, "X");
}

/**
 * Next shop ID from the shop name and a running number shared by all shops:
 * "Matara Branch" with SHP-…-006 as the highest → "SHP-MAT-007".
 */
export function nextShopId(name: string, existingIds: string[]): string {
  const max = existingIds.reduce((m, id) => {
    const n = parseInt(id.match(/(\d+)$/)?.[1] ?? "", 10);
    return Number.isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return `SHP-${shopNamePrefix(name)}-${String(max + 1).padStart(3, "0")}`;
}

/** "SHP-KAN-001" → "KAN". Used in other IDs, e.g. sales record SR-KAN-10483. */
export function shopCode(shopId: string): string {
  return shopId.match(/^SHP-([A-Z]{3})-/)?.[1] ?? "GEN";
}
