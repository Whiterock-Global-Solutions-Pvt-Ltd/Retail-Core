/**
 * Read functions for the Property Management module. Used by server components (pages).
 * They read the in-memory mock data today; swap the bodies for Django API calls later.
 */
import { connection } from "next/server";
import { propertyStore } from "@/lib/mock/property";
import type { MaintenanceRequest, PropertyAsset, PropertyLicence, WasteCollection } from "@/types/property";

const byId = <T extends { id: string }>(a: T, b: T) => b.id.localeCompare(a.id);

// Django: GET /api/property/assets/
export async function getPropertyAssets(): Promise<PropertyAsset[]> {
  await connection(); // read at request time, not at build (Cache Components)
  return [...propertyStore.assets].sort(byId);
}

// Django: GET /api/property/maintenance/
export async function getMaintenanceRequests(): Promise<MaintenanceRequest[]> {
  await connection();
  return [...propertyStore.maintenance].sort((a, b) => b.date.localeCompare(a.date) || byId(a, b));
}

// Django: GET /api/property/waste-collections/
export async function getWasteCollections(): Promise<WasteCollection[]> {
  await connection();
  return [...propertyStore.waste].sort((a, b) => b.date.localeCompare(a.date) || byId(a, b));
}

// Django: GET /api/property/licences/
export async function getPropertyLicences(): Promise<PropertyLicence[]> {
  await connection();
  return [...propertyStore.licences].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}
