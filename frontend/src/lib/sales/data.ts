import { connection } from "next/server";
import type { SalePaymentMethod, SalesRecord } from "@/types";
import { SAMPLE_SALES } from "@/lib/mock/data";
import { sampleBills } from "@/lib/mock/bills";
import { mockPaymentMethods } from "@/lib/mock/payment-methods";

/**
 * In-memory sales store shared by the sales pages and server actions, so view, edit and
 * delete stay consistent until the Django API is connected. Kept on globalThis so it
 * survives hot reloads in dev. Data resets when the server restarts.
 * TODO: replace with fetches to /api/sales/.
 */
// "V2": bills only (daily summaries were replaced by daily reports), with sample bills for the last 7 days
const g = globalThis as typeof globalThis & { __salesStoreV2?: SalesRecord[] };
export const salesStore: SalesRecord[] = (g.__salesStoreV2 ??= [...SAMPLE_SALES, ...sampleBills()].map((r) => ({ ...r })));

export async function getSalesRecords(): Promise<SalesRecord[]> {
  await connection();
  return structuredClone(salesStore);
}

export async function getSalesRecord(id: string): Promise<SalesRecord | null> {
  await connection();
  const record = salesStore.find((r) => r.id === id);
  return record ? structuredClone(record) : null;
}


/** Payment methods for the New sale screen. Django: GET /api/payment-methods/ */
export async function getPaymentMethods(): Promise<SalePaymentMethod[]> {
  await connection();
  return structuredClone(mockPaymentMethods);
}