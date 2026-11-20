"use server";

/**
 * Add / remove the payment methods shown on the New sale screen, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * Removing a method doesn't touch old sales: each bill keeps the method's name it was sold with.
 */
import { revalidatePath } from "next/cache";
import type { PaymentMethod, SalePaymentMethod } from "@/types";
import { mockUser } from "@/lib/mock/data";
import { mockPaymentMethods } from "@/lib/mock/payment-methods";
import { nextId } from "@/lib/stock";

export type PaymentMethodResult = { ok: true; method: SalePaymentMethod } | { ok: false; error: string };

const GROUPS: PaymentMethod[] = ["cash", "card", "other"];
/** "Split" is the split-payment option on the bill, so it can't be a method name */
const RESERVED = ["split"];

const allowed = () => mockUser.permissions === "*" || mockUser.permissions.includes("manage_settings");

/** Django: POST /api/payment-methods/ { name, group } */
export async function addPaymentMethod(name: string, group: PaymentMethod): Promise<PaymentMethodResult> {
  if (!allowed()) return { ok: false, error: "You don't have permission to change payment methods." };
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length < 2) return { ok: false, error: "Enter a name (at least 2 characters)." };
  if (clean.length > 30) return { ok: false, error: "Keep the name to 30 characters or less." };
  if (!GROUPS.includes(group)) return { ok: false, error: "Choose what it counts as." };
  const key = clean.toLowerCase();
  if (RESERVED.includes(key) || mockPaymentMethods.some((m) => m.name.toLowerCase() === key)) {
    return { ok: false, error: `“${clean}” already exists.` };
  }

  const method: SalePaymentMethod = {
    id: nextId(
      "PM",
      mockPaymentMethods.map((m) => m.id),
      2,
    ),
    name: clean,
    group,
  };
  mockPaymentMethods.push(method);
  revalidatePath("/sales", "layout");
  return { ok: true, method };
}

/** Django: DELETE /api/payment-methods/{id}/ */
export async function removePaymentMethod(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!allowed()) return { ok: false, error: "You don't have permission to change payment methods." };
  const index = mockPaymentMethods.findIndex((m) => m.id === id);
  if (index === -1) return { ok: false, error: "That payment method no longer exists." };
  if (mockPaymentMethods[index].builtIn) return { ok: false, error: `${mockPaymentMethods[index].name} can't be removed.` };
  mockPaymentMethods.splice(index, 1);
  revalidatePath("/sales", "layout");
  return { ok: true };
}