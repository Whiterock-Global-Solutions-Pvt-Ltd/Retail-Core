"use server";

/**
 * Create / update shops, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 */
import { revalidatePath } from "next/cache";
import { mockBusinesses, mockShopRecords, mockShops, mockSupplierRecords, mockUser } from "@/lib/mock/data";
import {
  MAX_OTHER_PHONES,
  OWN_DELIVERY,
  SHOP_DOCUMENT_TYPES,
  WEEK_DAYS,
  deliveryErrors,
  normalizeShopId,
  shopIdProblem,
  isWasteEmpty,
  wasteErrors,
} from "@/lib/shops";
import { todayLocal } from "@/lib/utils/dates";
import { isCurrency } from "@/lib/currency";
import { newSupplierErrors, type NewSupplierInput } from "@/lib/suppliers";
import { nextId, nowISO } from "@/lib/stock";
import { newLicenceErrors, type NewLicenceInput } from "@/lib/property";
import { propertyStore } from "@/lib/mock/property";
import type { NewWalletLogin } from "@/lib/passwords";
import { addWalletLogins, checkWalletLogins } from "@/lib/passwords/server";
import { can } from "@/lib/users";
import type { SupplierRecord } from "@/types/suppliers";
import type { ShopDelivery, ShopDocument, ShopRecord, ShopWaste } from "@/types/shops";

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
  delivery: ShopDelivery;
  /** Waste management method and collection details. Optional */
  waste?: ShopWaste;
  /** Shop ID typed by the user. Only used when creating: an existing shop's ID never changes. */
  id: string;
  /** Newly added files: name + type. Django: send the files themselves as multipart/form-data */
  documents: ShopDocument[];
  /** New suppliers to create with the shop (Add shop only). Same fields as Add supplier, no tax number. */
  suppliers?: NewSupplierInput[];
  /** Licences to register for the new shop (Add shop only). Same fields as Property › Licences › Add licence. */
  licences?: NewLicenceInput[];
  /** Logins to save to the Password Wallet for the new shop (Add shop only). Same fields as Add login. */
  walletLogins?: NewWalletLogin[];
}

/** First problem with the licences added on the shop form, or null. */
function checkLicences(licences: NewLicenceInput[]): string | null {
  for (const [i, l] of licences.entries()) {
    const problem = Object.values(newLicenceErrors(l))[0];
    if (problem) return `Licence ${i + 1}: ${problem}`;
  }
  return null;
}

/** Saves the licences to Property › Licences for the new shop. Call only after checkLicences() passed. */
function addLicences(licences: NewLicenceInput[], shopId: string, businessId: string) {
  const clean = (v: string) => v.trim().replace(/\s+/g, " ") || undefined;
  for (const l of licences) {
    // Django: POST /api/property/licences/ for each (or one nested create with the shop)
    propertyStore.licences.push({
      id: nextId("LIC", propertyStore.licences.map((x) => x.id), 4),
      businessId,
      shopId,
      type: clean(l.type) ?? "",
      licenceNumber: clean(l.licenceNumber),
      authority: clean(l.authority) ?? "",
      issueDate: l.issueDate,
      expiryDate: l.expiryDate,
      status: l.status === "Pending" ? "Pending" : "Active",
      notes: clean(l.notes),
      documents: l.documents.map((d) => ({ name: d.name, sizeKb: d.sizeKb })),
      createdBy: mockUser.fullName,
      createdAt: nowISO(),
    });
  }
}

/** First problem with the suppliers added on the shop form, or null. */
function checkSuppliers(suppliers: NewSupplierInput[]): string | null {
  const taken = mockSupplierRecords.map((s) => s.company.toLowerCase());
  for (const [i, s] of suppliers.entries()) {
    const problem = Object.values(newSupplierErrors(s, taken))[0];
    if (problem) return `Supplier ${i + 1}: ${problem}`;
    taken.push(s.company.trim().toLowerCase());
  }
  return null;
}

/** Saves the suppliers to Suppliers and returns their new IDs. Call only after checkSuppliers() passed. */
function addSuppliers(suppliers: NewSupplierInput[]): string[] {
  const text = (v: string) => v.trim() || undefined;
  return suppliers.map((s) => {
    const record: SupplierRecord = {
      id: nextId("SUP", mockSupplierRecords.map((r) => r.id), 3),
      name: s.name.trim(),
      company: s.company.trim(),
      category: s.category,
      status: s.status === "Inactive" ? "Inactive" : "Active",
      contactPerson: s.contactPerson.trim(),
      phone: s.phone.trim(),
      email: text(s.email),
      city: s.city.trim(),
      address: text(s.address),
      bankName: text(s.bankName),
      bankAccountName: text(s.bankAccountName),
      bankAccountNumber: text(s.bankAccountNumber.replace(/[\s-]/g, "")),
      paymentTerms: s.paymentTerms,
      notes: text(s.notes),
      createdAt: todayLocal(),
      createdBy: mockUser.fullName,
    };
    mockSupplierRecords.push(record);
    return record.id;
  });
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
  const deliveryProblem = Object.values(deliveryErrors(input.delivery))[0];
  if (deliveryProblem) return `Delivery: ${deliveryProblem}`;
  const wasteProblem = Object.values(wasteErrors(input.waste ?? { method: "" }))[0];
  if (wasteProblem) return `Waste management: ${wasteProblem}`;
  return null;
}

/** Trimmed copy. Platforms are dropped when the shop doesn't deliver to customers. */
function tidyDelivery(d: ShopDelivery): ShopDelivery {
  const text = (v?: string) => v?.trim() || undefined;
  return {
    customerDelivery: d.customerDelivery,
    platforms: d.customerDelivery
      ? d.platforms.map((p) => ({
          platform: p.platform,
          storeId: p.platform === OWN_DELIVERY ? undefined : text(p.storeId),
          otherName: p.platform === "Other" ? text(p.otherName) : undefined,
        }))
      : [],
    supplierDays: WEEK_DAYS.filter((day) => d.supplierDays.includes(day)),
    receiveFrom: d.receiveFrom || undefined,
    receiveTo: d.receiveTo || undefined,
    receivingContact: text(d.receivingContact),
    receivingPhone: text(d.receivingPhone),
    instructions: text(d.instructions),
  };
}

/** Trimmed copy, or undefined when nothing was filled in (waste details are optional). */
function tidyWaste(w: ShopWaste | undefined): ShopWaste | undefined {
  if (!w || isWasteEmpty(w)) return undefined;
  const text = (v?: string) => v?.trim() || undefined;
  return {
    method: w.method,
    provider: text(w.provider),
    frequency: w.frequency || undefined,
    nextCollection: w.nextCollection || undefined,
    storageLocation: text(w.storageLocation),
    notes: text(w.notes),
  };
}

/**
 * Books the shop's next collection date as a pick-up in Property Management › Waste collection,
 * unless it's in the past or that shop already has a pick-up on that day. Returns true if one was added.
 */
function bookNextCollection(shop: ShopRecord): boolean {
  const date = shop.waste?.nextCollection;
  if (!date || date < todayLocal()) return false;
  const list = propertyStore.waste;
  if (list.some((w) => w.shopId === shop.id && w.date === date && w.status !== "Cancelled")) return false;
  const frequency = shop.waste?.frequency;
  // Django: POST /api/property/waste-collections/ (or let the API do it when the shop is saved)
  list.push({
    id: nextId("WST", list.map((w) => w.id), 4),
    businessId: shop.businessId,
    shopId: shop.id,
    date,
    wasteType: "General",
    collector: shop.waste?.provider,
    contactName: shop.manager,
    phone: shop.phone,
    address: shop.waste?.storageLocation ?? shop.address ?? shop.name,
    status: "Scheduled",
    notes: frequency ? `${frequency} collection, booked from the shop's waste management details.` : "Booked from the shop's waste management details.",
    createdBy: mockUser.fullName,
    createdAt: nowISO(),
  });
  return true;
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
    delivery: tidyDelivery(input.delivery),
    waste: tidyWaste(input.waste),
  };
}

function refresh() {
  revalidatePath("/shops", "layout");
  // Daily reports show money in the shop's currency
  revalidatePath("/sales/daily-reports", "layout");
  // Sales › Delivery platforms lists each shop's delivery setup
  revalidatePath("/sales/delivery-platforms");
}

export async function createShop(input: ShopInput): Promise<ShopActionResult> {
  // Django: POST /api/shops/ (Django checks these permissions too)
  if (!can(mockUser, "shops.add")) return { ok: false, error: "You don't have permission to add shops." };
  if (input.suppliers?.length && !can(mockUser, "suppliers.list.add"))
    return { ok: false, error: "You don't have permission to add suppliers. Remove them and save again." };
  if (input.licences?.length && !can(mockUser, "property.licences.add"))
    return { ok: false, error: "You don't have permission to add licences. Remove them and save again." };
  if (input.documents.length && !can(mockUser, "shops.documents.add"))
    return { ok: false, error: "You don't have permission to upload shop documents. Remove them and save again." };
  if (input.licences?.some((l) => l.documents.length) && !can(mockUser, "property.documents.add"))
    return { ok: false, error: "You don't have permission to attach licence copies. Remove them and save again." };
  const error = check(input);
  if (error) return { ok: false, error };

  // The user types the shop ID; it's checked here again so two shops can never share one.
  const id = normalizeShopId(input.id);
  const idError = shopIdProblem(id, mockShopRecords.map((s) => s.id));
  if (idError) return { ok: false, error: idError };

  const suppliers = input.suppliers ?? [];
  const supplierError = checkSuppliers(suppliers);
  if (supplierError) return { ok: false, error: supplierError };

  const licences = input.licences ?? [];
  const licenceError = checkLicences(licences);
  if (licenceError) return { ok: false, error: licenceError };

  const walletLogins = input.walletLogins ?? [];
  if (walletLogins.length && !can(mockUser, "passwords.add"))
    return { ok: false, error: "You don't have permission to add Password Wallet logins. Remove them and save again." };
  const walletError = checkWalletLogins(walletLogins);
  if (walletError) return { ok: false, error: walletError };

  // TODO: the form has no Business field yet, so new shops go under the first business.
  const business = mockBusinesses[0];

  const shop: ShopRecord = {
    id,
    ...fields(input),
    businessId: business.id,
    business: business.name,
    city: "",
    documents: input.documents,
    // Django: POST /api/suppliers/ for each (or one nested create with the shop)
    supplierIds: suppliers.length ? addSuppliers(suppliers) : undefined,
    createdAt: todayLocal(),
    createdBy: mockUser.fullName,
  };
  mockShopRecords.push(shop);
  mockShops.push({ id, businessId: business.id, name: shop.name, currency: shop.currency });
  if (suppliers.length) revalidatePath("/suppliers", "layout");
  if (licences.length) addLicences(licences, id, business.id);
  if (licences.length || bookNextCollection(shop)) revalidatePath("/property", "layout");
  if (walletLogins.length) {
    // Django: POST /api/passwords/ for each (encrypted), or one nested create with the shop
    await addWalletLogins(walletLogins, id, business.id);
    revalidatePath("/passwords");
  }
  refresh();
  return { ok: true, id };
}

/**
 * Sales › Delivery platforms drawer: save a shop's delivery details (customer platforms + supplier deliveries).
 * Same fields and checks as the Delivery card on the shop form; replaces what was saved before.
 */
export async function saveShopDelivery(shopId: string, delivery: ShopDelivery): Promise<ShopActionResult> {
  // Django: PATCH /api/shops/<id>/ with { delivery }
  if (!can(mockUser, "sales.delivery.edit") && !can(mockUser, "sales.delivery.add"))
    return { ok: false, error: "You don't have permission to change delivery details." };
  const shop = mockShopRecords.find((s) => s.id === shopId);
  if (!shop) return { ok: false, error: "Choose a shop." };
  if (delivery.supplierDays.some((d) => !WEEK_DAYS.includes(d))) return { ok: false, error: "Choose days from the list." };
  const problem = Object.values(deliveryErrors(delivery))[0];
  if (problem) return { ok: false, error: problem };

  shop.delivery = tidyDelivery(delivery);
  refresh();
  return { ok: true, id: shopId };
}

export async function updateShop(id: string, input: ShopInput): Promise<ShopActionResult> {
  // Django: PATCH /api/shops/<id>/
  if (!can(mockUser, "shops.edit")) return { ok: false, error: "You don't have permission to edit shops." };
  if (input.documents.length && !can(mockUser, "shops.documents.add"))
    return { ok: false, error: "You don't have permission to upload shop documents. Remove them and save again." };
  const shop = mockShopRecords.find((s) => s.id === id);
  if (!shop) return { ok: false, error: "This shop no longer exists." };
  const error = check(input);
  if (error) return { ok: false, error };

  // The ID never changes, even if the shop is renamed — sales, stock and staff point to it.
  Object.assign(shop, fields(input));
  shop.documents = [...(shop.documents ?? []), ...input.documents];
  if (bookNextCollection(shop)) revalidatePath("/property", "layout");
  const short = mockShops.find((s) => s.id === id);
  if (short) {
    short.name = shop.name;
    short.currency = shop.currency;
  }
  refresh();
  return { ok: true, id };
}
