"use server";

import { revalidatePath } from "next/cache";
import type { DailySalesInput, SalesRecord } from "@/types";
import { mockBusinesses, mockShops, mockUser, nextRecordId } from "@/lib/mock-data";
import { salesStore } from "@/lib/sales-data";

export type SalesInputPayload = Omit<DailySalesInput, "document">;

/**
 * Create (no id) or update (with id) a daily sales record.
 * TODO: replace with POST /api/sales/ and PATCH /api/sales/{id}/.
 */
export async function saveSalesRecord(input: SalesInputPayload, id?: string): Promise<{ id: string }> {
  const shop = mockShops.find((s) => s.id === input.shopId);
  const business = shop && mockBusinesses.find((b) => b.id === shop.businessId);
  if (!shop || !business) throw new Error("Choose a valid business and shop.");

  const duplicate = salesStore.some(
    (r) => r.id !== id && r.biz === business.name && r.shop === shop.name && r.date === input.date,
  );
  if (duplicate) throw new Error(`A record already exists for ${shop.name} on this date.`);

  const fields = {
    date: input.date,
    biz: business.name,
    shop: shop.name,
    cash: input.cash,
    card: input.card,
    other: input.other,
    refund: input.refund,
    txns: input.txns,
    notes: input.notes,
    status: (input.submit ? "Pending" : "Draft") as SalesRecord["status"],
  };

  let savedId: string;
  if (id) {
    const index = salesStore.findIndex((r) => r.id === id);
    if (index === -1) throw new Error(`${id} no longer exists.`);
    if (salesStore[index].status === "Approved") throw new Error(`${id} is approved and can't be edited.`);
    salesStore[index] = { ...salesStore[index], ...fields };
    savedId = id;
  } else {
    savedId = nextRecordId(salesStore);
    salesStore.push({ id: savedId, by: mockUser.fullName, ...fields });
  }

  revalidatePath("/sales");
  revalidatePath(`/sales/${savedId}`);
  return { id: savedId };
}

/** TODO: replace with DELETE /api/sales/{id}/. */
export async function deleteSalesRecord(id: string): Promise<void> {
  const index = salesStore.findIndex((r) => r.id === id);
  if (index === -1) return;
  if (salesStore[index].status === "Approved") {
    throw new Error("Approved records can't be deleted. Make a correction with a reason instead.");
  }
  salesStore.splice(index, 1);
  revalidatePath("/sales");
}
