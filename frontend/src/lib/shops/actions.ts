"use server";

/**
 * Create / update shops, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 */
import { revalidatePath } from "next/cache";
import { mockBusinesses, mockShopRecords, mockShops, mockUser } from "@/lib/mock/data";
import { nextShopId, WEEK_DAYS } from "@/lib/shops";
import { todayLocal } from "@/lib/utils/dates";
import type { ShopRecord } from "@/types/shops";

export type ShopActionResult = { ok: true; id: string } | { ok: false; error: string };

export interface ShopInput {
  name: string;
  manager: string;
  phone: string;
  email: string;
  address: string;
  openingTime: string;
  closingTime: string;
  workingDays: string[];
  openingDate: string;
  status: ShopRecord["status"];
  notes: string;
  /** File names only. Django: send the files themselves as multipart/form-data */
  documentNames: string[];
}

function check(input: ShopInput): string | null {
  if (!input.name.trim()) return "Enter the shop or branch name.";
  if (!input.manager.trim()) return "Enter the branch manager's name.";
  if (!/^0\d{9}$/.test(input.phone.replace(/[\s-]/g, ""))) return "Enter a 10-digit contact number starting with 0.";
  if (!input.openingTime || !input.closingTime || input.closingTime <= input.openingTime)
    return "Closing time must be later than opening time.";
  if (input.workingDays.length === 0) return "Select at least one working day.";
  return null;
}

function fields(input: ShopInput) {
  return {
    name: input.name.trim(),
    manager: input.manager.trim(),
    phone: input.phone.trim(),
    email: input.email.trim() || undefined,
    address: input.address.trim() || undefined,
    openingTime: input.openingTime,
    closingTime: input.closingTime,
    workingDays: WEEK_DAYS.filter((d) => input.workingDays.includes(d)),
    openingDate: input.openingDate || undefined,
    status: input.status,
    notes: input.notes.trim() || undefined,
  };
}

function refresh() {
  revalidatePath("/shops", "layout");
}

export async function createShop(input: ShopInput): Promise<ShopActionResult> {
  // Django: POST /api/shops/
  const error = check(input);
  if (error) return { ok: false, error };

  // TODO: the form has no Business field yet, so new shops go under the first business.
  const business = mockBusinesses[0];
  const id = nextShopId(input.name, mockShopRecords.map((s) => s.id));

  const shop: ShopRecord = {
    id,
    ...fields(input),
    businessId: business.id,
    business: business.name,
    city: "",
    documentNames: input.documentNames,
    createdAt: todayLocal(),
    createdBy: mockUser.fullName,
  };
  mockShopRecords.push(shop);
  mockShops.push({ id, businessId: business.id, name: shop.name });
  refresh();
  return { ok: true, id };
}

export async function updateShop(id: string, input: ShopInput): Promise<ShopActionResult> {
  // Django: PATCH /api/shops/<id>/
  const shop = mockShopRecords.find((s) => s.id === id);
  if (!shop) return { ok: false, error: "This shop no longer exists." };
  const error = check(input);
  if (error) return { ok: false, error };

  // The ID never changes, even if the shop is renamed — sales, stock and staff point to it.
  Object.assign(shop, fields(input));
  shop.documentNames = [...(shop.documentNames ?? []), ...input.documentNames];
  const short = mockShops.find((s) => s.id === id);
  if (short) short.name = shop.name;
  refresh();
  return { ok: true, id };
}
