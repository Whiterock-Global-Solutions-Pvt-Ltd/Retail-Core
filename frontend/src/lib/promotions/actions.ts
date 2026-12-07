"use server";

/**
 * Create / update / delete for promotions, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * The same checks as the form run here, so the rules hold even if someone calls an action directly.
 */
import { revalidatePath } from "next/cache";
import type { Promotion, PromotionInput, PromotionSavedStatus } from "@/types/index";
import { mockPromotions } from "@/lib/mock/promotions";
import { mockUser } from "@/lib/mock/data";
import { mockStock } from "@/lib/mock/stock";
import { checkPromotion, normaliseCode, promotionToInput } from "@/lib/promotions";
import { nextId, nowISO } from "@/lib/stock";
import { can } from "@/lib/users";

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });

function refresh() {
  revalidatePath("/promotions", "layout");
}

function firstError(input: PromotionInput, editing?: Promotion): string | null {
  const checks = checkPromotion(input, { promotions: mockPromotions, products: mockStock.products, editing });
  return checks.find((c) => c.type === "err")?.text ?? null;
}

function fields(input: PromotionInput) {
  const special = input.type === "Special Price";
  return {
    code: normaliseCode(input.code),
    name: input.name.trim(),
    description: input.description.trim() || undefined,
    type: input.type,
    value: input.value,
    minSpend: input.minSpend ?? undefined,
    usageLimit: input.usageLimit ?? undefined,
    productIds: [...new Set(input.productIds)],
    // A special price is for the chosen products only.
    categories: special ? [] : [...new Set(input.categories)],
    allShops: input.allShops,
    shopIds: input.allShops ? [] : [...new Set(input.shopIds)],
    startDate: input.startDate,
    endDate: input.endDate,
    status: input.status,
    notes: input.notes.trim() || undefined,
  };
}

export async function createPromotion(input: PromotionInput): Promise<ActionResult> {
  // Django: POST /api/promotions/  (send FormData if input.documents has files)
  if ((input.documents ?? []).length && !can(mockUser, "promotions.documents.add")) return fail("You don't have permission to upload promotion documents. Remove them and save again.");
  const error = firstError(input);
  if (error) return fail(`${error}.`);

  const promotion: Promotion = {
    id: nextId("PRM", mockPromotions.map((p) => p.id), 4),
    ...fields(input),
    documentNames: (input.documents ?? []).map((f) => f.name),
    stats: { uses: 0, discountGiven: 0, revenue: 0 },
    createdAt: nowISO(),
    createdBy: mockUser.fullName,
  };
  mockPromotions.push(promotion);
  refresh();
  return { ok: true, id: promotion.id };
}

export async function updatePromotion(id: string, input: PromotionInput): Promise<ActionResult> {
  // Django: PATCH /api/promotions/<id>/
  const promotion = mockPromotions.find((p) => p.id === id);
  if (!promotion) return fail("Promotion not found.");
  if (promotion.stats.uses > 0 && normaliseCode(input.code) !== promotion.code) {
    return fail("This promotion has been used, so its code can't change.");
  }
  if ((input.documents ?? []).length && !can(mockUser, "promotions.documents.add")) return fail("You don't have permission to upload promotion documents. Remove them and save again.");
  const error = firstError(input, promotion);
  if (error) return fail(`${error}.`);

  Object.assign(promotion, fields(input));
  const added = (input.documents ?? []).map((f) => f.name);
  if (added.length) promotion.documentNames = [...promotion.documentNames, ...added];
  refresh();
  return { ok: true, id };
}

export async function setPromotionStatus(id: string, status: PromotionSavedStatus): Promise<ActionResult> {
  // Django: PATCH /api/promotions/<id>/ { status }
  const promotion = mockPromotions.find((p) => p.id === id);
  if (!promotion) return fail("Promotion not found.");
  if (status === "Active") {
    const error = firstError({ ...promotionToInput(promotion), status }, promotion);
    if (error)
      return fail(`Can't activate yet: ${error.charAt(0).toLowerCase()}${error.slice(1)}. Edit the promotion first.`);
  }
  promotion.status = status;
  refresh();
  return { ok: true, id };
}

export async function deletePromotion(id: string): Promise<ActionResult> {
  // Django: DELETE /api/promotions/<id>/
  const index = mockPromotions.findIndex((p) => p.id === id);
  if (index === -1) return fail("Promotion not found.");
  if (mockPromotions[index].stats.uses > 0) {
    return fail("This promotion has been used at the till, so it's kept for reports. Set it to Inactive instead.");
  }
  mockPromotions.splice(index, 1);
  refresh();
  return { ok: true, id };
}