"use server";

/**
 * Create / update shops, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 */
import { revalidatePath } from "next/cache";
import { mockBusinesses, mockShopRecords, mockShops, mockUser } from "@/lib/mock/data";
import { MAX_OTHER_PHONES, SHOP_DOCUMENT_TYPES, nextShopId, WEEK_DAYS } from "@/lib/shops";
import { todayLocal } from "@/lib/utils/dates";
import { isCurrency } from "@/lib/currency";
import type { ShopDocument, ShopRecord } from "@/types/shops";

export type ShopActionResult = { ok: true; id: string } | { ok: false; error: string };

export interface ShopInput {
  name: string;
  manager: string;
  phone: string;
  otherPhones: string[];
  email: string;
  address: string;
  postalCode: string;
  openingTime: string;
  closingTime: string;
  workingDays: string[];
  openingDate: string;
  status: ShopRecord["status"];
  /** ISO code, e.g. "GBP" */
  currency: string;
  notes: string;
  /** Newly added files: name + type. Django: send the files themselves as multipart/form-data */
  documents: ShopDocument[];
}

function check(input: ShopInput): string | null {
  if (!input.name.trim()) return "Enter the shop or branch name.";
  if (!input.manager.trim()) return "Enter the branch manager's name.";
  const digits = (p: string) => p.replace(/[\s-]/g, "");
  if (!/^0\d{9}$/.test(digits(input.phone))) return "Enter a 10-digit contact number starting with 0.";
  const others = input.otherPhones.map(digits).filter(Boolean);
  if (others.length > MAX_OTHER_PHONES) return `Add up to ${MAX_OTHER_PHONES} other numbers.`;
  if (others.some((p) => !/^0\d{9}$/.test(p))) return "Each other number must be 10 digits starting with 0.";
  const all = [digits(input.phone), ...others];
  if (new Set(all).size !== all.length) return "The same contact number is added twice.";
  if (input.postalCode.trim() && !/^\d{5}$/.test(input.postalCode.trim())) return "Postal code must be 5 digits.";
  if (!input.openingTime || !input.closingTime || input.closingTime <= input.openingTime)
    return "Closing time must be later than opening time.";
  if (!isCurrency(input.currency)) return "Choose the shop's currency.";
  if (input.workingDays.length === 0) return "Select at least one working day.";
  if (input.documents.some((d) => !(SHOP_DOCUMENT_TYPES as readonly string[]).includes(d.type)))
    return "Choose a document type for each file.";
  return null;
}

function fields(input: ShopInput) {
  return {
    name: input.name.trim(),
    manager: input.manager.trim(),
    phone: input.phone.trim(),
    otherPhones: input.otherPhones.map((p) => p.trim()).filter(Boolean),
    email: input.email.trim() || undefined,
    address: input.address.trim() || undefined,
    postalCode: input.postalCode.trim() || undefined,
    openingTime: input.openingTime,
    closingTime: input.closingTime,
    workingDays: WEEK_DAYS.filter((d) => input.workingDays.includes(d)),
    openingDate: input.openingDate || undefined,
    status: input.status,
    currency: input.currency,
    notes: input.notes.trim() || undefined,
  };
}

function refresh() {
  revalidatePath("/shops", "layout");
  // Daily reports show money in the shop's currency
  revalidatePath("/sales/daily-reports", "layout");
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
    documents: input.documents,
    createdAt: todayLocal(),
    createdBy: mockUser.fullName,
  };
  mockShopRecords.push(shop);
  mockShops.push({ id, businessId: business.id, name: shop.name, currency: shop.currency });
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
  shop.documents = [...(shop.documents ?? []), ...input.documents];
  const short = mockShops.find((s) => s.id === id);
  if (short) {
    short.name = shop.name;
    short.currency = shop.currency;
  }
  refresh();
  return { ok: true, id };
}
