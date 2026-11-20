/**
 * Read functions for the Suppliers module. Used by server components (pages).
 * They read the in-memory mock data today; swap the bodies for Django API calls later.
 */
import { connection } from "next/server";
import { mockSupplierDocuments, mockSupplierProducts, mockSupplierRecords } from "@/lib/mock/data";
import type { SupplierDocument, SupplierPayment, SupplierPurchase, SupplierRecord } from "@/types/suppliers";
import { supplierStore } from "@/lib/suppliers/store";
import { todayLocal } from "@/lib/utils/dates";
import { purchaseStatus, type SupplierProfileData } from "@/lib/suppliers";

const newestFirst = <T extends { date: string; id: string }>(a: T, b: T) =>
  b.date.localeCompare(a.date) || b.id.localeCompare(a.id);

/** Copies with the status worked out for today, so "Overdue" is always current. */
function withStatus(rows: SupplierPurchase[]): SupplierPurchase[] {
  const today = todayLocal();
  return rows.map((p) => ({ ...p, status: purchaseStatus(p, today) })).sort(newestFirst);
}

// Django: GET /api/suppliers/
export async function getSuppliers(): Promise<SupplierRecord[]> {
  await connection(); // read at request time, not at build (Cache Components)
  return mockSupplierRecords;
}

// Django: GET /api/suppliers/{id}/
export async function getSupplier(id: string): Promise<SupplierRecord | null> {
  await connection();
  return mockSupplierRecords.find((s) => s.id === id) ?? null;
}

// Django: GET /api/purchases/
export async function getAllPurchases(): Promise<SupplierPurchase[]> {
  await connection();
  return withStatus(supplierStore.purchases);
}

// Django: GET /api/supplier-payments/
export async function getAllSupplierPayments(): Promise<SupplierPayment[]> {
  await connection();
  return [...supplierStore.payments].sort(newestFirst);
}

// Django: GET /api/suppliers/{id}/documents/
export async function getSupplierDocuments(id: string): Promise<SupplierDocument[]> {
  await connection();
  return mockSupplierDocuments.filter((d) => d.supplierId === id);
}

// Django: one call to GET /api/suppliers/{id}/profile/ (or several calls in parallel)
export async function getSupplierProfile(id: string): Promise<SupplierProfileData | null> {
  const supplier = await getSupplier(id);
  if (!supplier) return null;
  return {
    supplier,
    products: mockSupplierProducts.filter((p) => p.supplierId === id),
    purchases: withStatus(supplierStore.purchases.filter((p) => p.supplierId === id)),
    payments: supplierStore.payments.filter((p) => p.supplierId === id).sort(newestFirst),
    documents: await getSupplierDocuments(id),
  };
}