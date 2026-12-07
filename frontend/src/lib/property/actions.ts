"use server";

/**
 * Save property assets, maintenance requests, waste collections and licences, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * The rules live here so they hold even if someone calls an action directly.
 */
import { revalidatePath } from "next/cache";
import { mockShops, mockUser } from "@/lib/mock/data";
import { propertyStore } from "@/lib/mock/property";
import { nextId, nowISO } from "@/lib/stock";
import { todayLocal } from "@/lib/utils/dates";
import { can } from "@/lib/users";
import {
  ASSET_STATUSES,
  MAINTENANCE_PRIORITIES,
  MAINTENANCE_STATUSES,
  MAX_FILES,
  WASTE_STATUSES,
  WASTE_TYPES,
  isValidPhone,
} from "@/lib/property";
import type {
  AssetStatus,
  LicenceSavedStatus,
  MaintenancePriority,
  MaintenanceStatus,
  PropertyAttachment,
  WasteStatus,
  WasteType,
} from "@/types/property";

export type PropertyActionResult = { ok: true; id: string } | { ok: false; error: string };
const fail = (error: string): PropertyActionResult => ({ ok: false, error });

const refresh = () => revalidatePath("/property", "layout");
const clean = (s: string | undefined) => s?.trim().replace(/\s+/g, " ") || undefined;
const isDate = (s: string | undefined) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** The shop must exist; its business is taken from the shop. */
function shopOf(shopId: string) {
  return mockShops.find((s) => s.id === shopId);
}

function checkFiles(files: PropertyAttachment[]): string | null {
  return files.length > MAX_FILES ? `You can attach up to ${MAX_FILES} files.` : null;
}

/**
 * Adding files needs Property › Property documents: Add, removing saved ones needs Delete (Users & Roles).
 * `before` = the files saved on the record, `after` = the list sent from the form.
 */
function fileRightsProblem(before: PropertyAttachment[], after: PropertyAttachment[]): string | null {
  const added = after.some((f) => !before.some((b) => b.name === f.name));
  const removed = before.some((b) => !after.some((f) => f.name === b.name));
  if (added && !can(mockUser, "property.documents.add")) return "You don't have permission to attach documents.";
  if (removed && !can(mockUser, "property.documents.delete")) return "You don't have permission to remove documents.";
  return null;
}

/* ───────────── Assets ───────────── */

export interface AssetInput {
  /** Set when editing */
  id?: string;
  shopId: string;
  name: string;
  type: string;
  location: string;
  assignedTo: string;
  contact: string;
  serialNumber: string;
  warrantyExpiry: string;
  status: AssetStatus;
  notes: string;
  /** The full list of files after the edit. Django: send new files as multipart/form-data */
  documents: PropertyAttachment[];
}

export async function saveAsset(input: AssetInput): Promise<PropertyActionResult> {
  const shop = shopOf(input.shopId);
  if (!shop) return fail("Choose a shop.");
  const name = clean(input.name);
  if (!name) return fail("Enter the asset name.");
  const location = clean(input.location);
  if (!location) return fail("Enter where the asset is.");
  if (!ASSET_STATUSES.includes(input.status)) return fail("Choose a valid status.");
  if (input.contact.trim() && !isValidPhone(input.contact)) return fail("Enter a valid contact number.");
  if (input.warrantyExpiry && !isDate(input.warrantyExpiry)) return fail("Enter a valid warranty date.");
  const fileError = checkFiles(input.documents);
  if (fileError) return fail(fileError);
  const rightsError = fileRightsProblem(
    propertyStore.assets.find((a) => a.id === input.id)?.documents ?? [],
    input.documents,
  );
  if (rightsError) return fail(rightsError);

  const list = propertyStore.assets;
  const duplicate = list.find(
    (a) => a.id !== input.id && a.shopId === shop.id && a.name.toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) return fail(`${shop.name} already has an asset called “${name}” (${duplicate.id}).`);

  const fields = {
    businessId: shop.businessId,
    shopId: shop.id,
    name,
    type: clean(input.type) ?? "Other",
    location,
    assignedTo: clean(input.assignedTo),
    contact: clean(input.contact),
    serialNumber: clean(input.serialNumber),
    warrantyExpiry: input.warrantyExpiry || undefined,
    status: input.status,
    notes: clean(input.notes),
    documents: input.documents,
  };

  // Django: PUT /api/property/assets/{id}/  or  POST /api/property/assets/
  if (input.id) {
    const asset = list.find((a) => a.id === input.id);
    if (!asset) return fail("This asset no longer exists.");
    Object.assign(asset, fields);
    refresh();
    return { ok: true, id: asset.id };
  }
  const id = nextId("AST", list.map((a) => a.id), 4);
  list.push({ id, ...fields, createdAt: nowISO(), createdBy: mockUser.fullName });
  refresh();
  return { ok: true, id };
}

export async function deleteAsset(id: string): Promise<PropertyActionResult> {
  const list = propertyStore.assets;
  const index = list.findIndex((a) => a.id === id);
  if (index < 0) return fail("This asset no longer exists.");
  const used = propertyStore.maintenance.filter((m) => m.assetId === id).length;
  if (used > 0) return fail(`It has ${used} maintenance request${used === 1 ? "" : "s"}. Mark it as Retired instead.`);
  // Django: DELETE /api/property/assets/{id}/
  list.splice(index, 1);
  refresh();
  return { ok: true, id };
}

/* ───────────── Maintenance requests ───────────── */

export interface MaintenanceInput {
  id?: string;
  shopId: string;
  date: string;
  issue: string;
  /** "" = not a registered asset; then `location` is required */
  assetId: string;
  location: string;
  priority: MaintenancePriority;
  technician: string;
  cost: number | null;
  notes: string;
}

export async function saveMaintenanceRequest(input: MaintenanceInput): Promise<PropertyActionResult> {
  const shop = shopOf(input.shopId);
  if (!shop) return fail("Choose a shop.");
  const issue = clean(input.issue);
  if (!issue) return fail("Describe the issue.");
  if (!isDate(input.date)) return fail("Enter the date the issue was reported.");
  if (input.date > todayLocal()) return fail("The request date can't be in the future.");
  if (!MAINTENANCE_PRIORITIES.includes(input.priority)) return fail("Choose a priority.");
  if (input.cost !== null && (!Number.isFinite(input.cost) || input.cost < 0)) return fail("Enter a valid cost.");

  const asset = input.assetId ? propertyStore.assets.find((a) => a.id === input.assetId) : undefined;
  if (input.assetId && (!asset || asset.shopId !== shop.id)) return fail("Choose an asset from the same shop.");
  const location = clean(input.location);
  if (!asset && !location) return fail("Choose an asset, or say where the issue is.");

  const fields = {
    businessId: shop.businessId,
    shopId: shop.id,
    date: input.date,
    issue,
    assetId: asset?.id,
    location: asset ? undefined : location,
    priority: input.priority,
    technician: clean(input.technician),
    cost: input.cost ?? undefined,
    notes: clean(input.notes),
  };

  const list = propertyStore.maintenance;
  // Django: PUT /api/property/maintenance/{id}/  or  POST /api/property/maintenance/
  if (input.id) {
    const req = list.find((m) => m.id === input.id);
    if (!req) return fail("This request no longer exists.");
    Object.assign(req, fields);
    refresh();
    return { ok: true, id: req.id };
  }
  const id = nextId("MNT", list.map((m) => m.id), 4);
  list.push({ id, ...fields, status: "Pending", reportedBy: mockUser.fullName, createdAt: nowISO() });
  // A new urgent issue on a working asset means it needs repair
  if (asset && asset.status === "Operational" && input.priority === "Urgent") asset.status = "Needs repair";
  refresh();
  return { ok: true, id };
}

export async function setMaintenanceStatus(
  id: string,
  status: MaintenanceStatus,
  cost?: number | null,
): Promise<PropertyActionResult> {
  if (!MAINTENANCE_STATUSES.includes(status)) return fail("Choose a valid status.");
  const req = propertyStore.maintenance.find((m) => m.id === id);
  if (!req) return fail("This request no longer exists.");
  if (cost != null && (!Number.isFinite(cost) || cost < 0)) return fail("Enter a valid cost.");

  // Django: PATCH /api/property/maintenance/{id}/ { status, cost }
  req.status = status;
  if (cost != null) req.cost = cost;
  req.completedOn = status === "Completed" ? todayLocal() : undefined;

  // Completing the last open request on an asset puts it back in service
  if (status === "Completed" && req.assetId) {
    const asset = propertyStore.assets.find((a) => a.id === req.assetId);
    const stillOpen = propertyStore.maintenance.some(
      (m) => m.assetId === req.assetId && (m.status === "Pending" || m.status === "In progress"),
    );
    if (asset && !stillOpen && (asset.status === "Needs repair" || asset.status === "Out of service")) {
      asset.status = "Operational";
    }
  }
  refresh();
  return { ok: true, id };
}

/* ───────────── Waste collection ───────────── */

export interface WasteInput {
  id?: string;
  shopId: string;
  date: string;
  wasteType: WasteType;
  collector: string;
  contactName: string;
  phone: string;
  address: string;
  notes: string;
}

export async function saveWasteCollection(input: WasteInput): Promise<PropertyActionResult> {
  const shop = shopOf(input.shopId);
  if (!shop) return fail("Choose a shop.");
  if (!isDate(input.date)) return fail("Enter the pick-up date.");
  if (!WASTE_TYPES.includes(input.wasteType)) return fail("Choose the type of waste.");
  const contactName = clean(input.contactName);
  if (!contactName) return fail("Enter a contact name.");
  if (!isValidPhone(input.phone)) return fail("Enter a valid phone number.");
  const address = clean(input.address);
  if (!address) return fail("Enter the collection address.");

  const fields = {
    businessId: shop.businessId,
    shopId: shop.id,
    date: input.date,
    wasteType: input.wasteType,
    collector: clean(input.collector),
    contactName,
    phone: input.phone.trim(),
    address,
    notes: clean(input.notes),
  };

  const list = propertyStore.waste;
  // Django: PUT /api/property/waste-collections/{id}/  or  POST /api/property/waste-collections/
  if (input.id) {
    const w = list.find((x) => x.id === input.id);
    if (!w) return fail("This collection no longer exists.");
    Object.assign(w, fields);
    refresh();
    return { ok: true, id: w.id };
  }
  if (input.date < todayLocal()) return fail("The pick-up date can't be in the past.");
  const id = nextId("WST", list.map((w) => w.id), 4);
  list.push({ id, ...fields, status: "Scheduled", createdBy: mockUser.fullName, createdAt: nowISO() });
  refresh();
  return { ok: true, id };
}

export async function setWasteStatus(id: string, status: WasteStatus): Promise<PropertyActionResult> {
  if (!WASTE_STATUSES.includes(status)) return fail("Choose a valid status.");
  const w = propertyStore.waste.find((x) => x.id === id);
  if (!w) return fail("This collection no longer exists.");
  if ((status === "Collected" || status === "Missed") && w.date > todayLocal()) {
    return fail("The pick-up date hasn't come yet.");
  }
  // Django: PATCH /api/property/waste-collections/{id}/ { status }
  w.status = status;
  refresh();
  return { ok: true, id };
}

/* ───────────── Licences ───────────── */

export interface LicenceInput {
  id?: string;
  shopId: string;
  type: string;
  licenceNumber: string;
  authority: string;
  issueDate: string;
  expiryDate: string;
  status: LicenceSavedStatus;
  notes: string;
  documents: PropertyAttachment[];
}

export async function saveLicence(input: LicenceInput): Promise<PropertyActionResult> {
  const shop = shopOf(input.shopId);
  if (!shop) return fail("Choose a shop.");
  const type = clean(input.type);
  if (!type) return fail("Enter the licence type.");
  const authority = clean(input.authority);
  if (!authority) return fail("Enter the issuing authority.");
  if (!isDate(input.issueDate) || !isDate(input.expiryDate)) return fail("Enter the issue and expiry dates.");
  if (input.expiryDate <= input.issueDate) return fail("The expiry date must be after the issue date.");
  if (input.status !== "Active" && input.status !== "Pending") return fail("Choose a valid status.");
  const fileError = checkFiles(input.documents);
  if (fileError) return fail(fileError);
  const rightsError = fileRightsProblem(
    propertyStore.licences.find((l) => l.id === input.id)?.documents ?? [],
    input.documents,
  );
  if (rightsError) return fail(rightsError);

  const fields = {
    businessId: shop.businessId,
    shopId: shop.id,
    type,
    licenceNumber: clean(input.licenceNumber),
    authority,
    issueDate: input.issueDate,
    expiryDate: input.expiryDate,
    status: input.status,
    notes: clean(input.notes),
    documents: input.documents,
  };

  const list = propertyStore.licences;
  // Django: PUT /api/property/licences/{id}/  or  POST /api/property/licences/
  if (input.id) {
    const l = list.find((x) => x.id === input.id);
    if (!l) return fail("This licence no longer exists.");
    Object.assign(l, fields);
    refresh();
    return { ok: true, id: l.id };
  }
  const id = nextId("LIC", list.map((l) => l.id), 4);
  list.push({ id, ...fields, createdBy: mockUser.fullName, createdAt: nowISO() });
  refresh();
  return { ok: true, id };
}

export async function deleteLicence(id: string): Promise<PropertyActionResult> {
  const list = propertyStore.licences;
  const index = list.findIndex((l) => l.id === id);
  if (index < 0) return fail("This licence no longer exists.");
  // Django: DELETE /api/property/licences/{id}/
  list.splice(index, 1);
  refresh();
  return { ok: true, id };
}
