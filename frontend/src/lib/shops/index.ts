/**
 * Shop Management rules and helpers (safe in the browser).
 * Reading data: @/lib/shops/data (server).
 */

import type { DeliveryPlatformLink, ShopDelivery, ShopRecord, ShopWaste } from "@/types/shops";

export type { DeliveryPlatformLink, ShopDelivery, ShopRecord, ShopWaste };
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

// --- Delivery ---------------------------------------------------------------

/** Ways a shop delivers to customers. "Own delivery" = the shop's own drivers (no store ID). */
export const DELIVERY_PLATFORMS = ["Uber Eats", "Deliveroo", "Just Eat", "Own delivery", "Other"] as const;
export const OWN_DELIVERY = "Own delivery";

export const emptyDelivery = (): ShopDelivery => ({ customerDelivery: false, platforms: [], supplierDays: [] });

/** "Other" shows the name the shop typed in. */
export const platformLabel = (p: DeliveryPlatformLink) => (p.platform === "Other" && p.otherName ? p.otherName : p.platform);

/**
 * Problems with the delivery details, keyed by form field name (empty = fine).
 * Used by the form (to mark fields) and the server action (to refuse bad input).
 */
export function deliveryErrors(d: ShopDelivery): Record<string, string> {
  const errors: Record<string, string> = {};
  if (d.customerDelivery && d.platforms.length === 0) errors.delivery_platforms = "Choose at least one delivery platform.";
  if (d.platforms.some((p) => !(DELIVERY_PLATFORMS as readonly string[]).includes(p.platform)))
    errors.delivery_platforms = "Choose platforms from the list.";
  if (d.customerDelivery && d.platforms.some((p) => p.platform === "Other" && !p.otherName?.trim()))
    errors.delivery_other_name = "Enter the platform name.";
  if (d.receiveFrom && d.receiveTo && d.receiveTo <= d.receiveFrom)
    errors.receive_to = "Must be later than the start time.";
  const phone = (d.receivingPhone ?? "").replace(/[\s-]/g, "");
  if (phone && !/^0\d{9}$/.test(phone)) errors.receiving_phone = "Enter 10 digits starting with 0.";
  return errors;
}

// --- Waste management ----------------------------------------------------------

/** How the shop handles its waste. "External"/"Both" = a collection company picks it up. */
export const WASTE_METHODS = [
  { value: "Internal", label: "Internal waste management" },
  { value: "External", label: "External waste collection company" },
  { value: "Both", label: "Both internal and external" },
] as const;

export const WASTE_FREQUENCIES = ["Daily", "Weekly", "Twice a week", "Monthly", "On demand"] as const;

export const wasteMethodLabel = (method: string) => WASTE_METHODS.find((m) => m.value === method)?.label ?? method;

/** True when nothing was filled in, so the shop is saved without waste details. */
export const isWasteEmpty = (w: ShopWaste) =>
  !w.method && !w.provider?.trim() && !w.frequency && !w.nextCollection && !w.storageLocation?.trim() && !w.notes?.trim();

/**
 * Problems with the waste details, keyed by form field name (empty = fine). Every field is optional;
 * this only catches values that aren't from the lists. Used by the form and the server action.
 */
export function wasteErrors(w: ShopWaste): Record<string, string> {
  const errors: Record<string, string> = {};
  if (w.method && !WASTE_METHODS.some((m) => m.value === w.method)) errors.waste_method = "Choose a method from the list.";
  if (w.frequency && !(WASTE_FREQUENCIES as readonly string[]).includes(w.frequency))
    errors.waste_frequency = "Choose a frequency from the list.";
  if (w.nextCollection && !/^\d{4}-\d{2}-\d{2}$/.test(w.nextCollection)) errors.waste_next_collection = "Enter a valid date.";
  return errors;
}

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

// --- Shop ID ------------------------------------------------------------------
// Typed in by the user when the shop is added, then never changed (sales, stock and staff point to it).

/** 1–20 capital letters, numbers and hyphens, not starting or ending with a hyphen: "SHP-KAN-001", "KANDY1". */
export const SHOP_ID_PATTERN = /^[A-Z0-9](?:[A-Z0-9-]{0,18}[A-Z0-9])?$/;
export const SHOP_ID_MAX = 20;

/** " shp-kan-001 " → "SHP-KAN-001" */
export const normalizeShopId = (raw: string) => raw.trim().toUpperCase();

/** Why this (normalized) shop ID can't be used, or null if it's fine. Used by the form and the server action. */
export function shopIdProblem(id: string, existingIds: string[]): string | null {
  if (!id) return "Enter the shop ID.";
  if (!SHOP_ID_PATTERN.test(id)) return `Use up to ${SHOP_ID_MAX} letters, numbers and hyphens, e.g. SHP-KAN-001.`;
  if (existingIds.some((x) => x.toUpperCase() === id)) return "This shop ID is already used by another shop.";
  return null;
}

/**
 * Short code used inside other IDs, e.g. sales record SR-KAN-10483.
 * "SHP-KAN-001" → "KAN"; any other ID → its letters and numbers ("KANDY-1" → "KANDY1").
 */
export function shopCode(shopId: string): string {
  return shopId.match(/^SHP-([A-Z]{3})-/)?.[1] ?? (shopId.toUpperCase().replace(/[^A-Z0-9]/g, "") || "GEN");
}
