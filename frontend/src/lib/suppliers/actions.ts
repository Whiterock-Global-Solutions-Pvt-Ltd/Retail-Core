"use server";

/**
 * Create purchase orders, receive goods and record payments, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * The business rules live here so they hold even if someone calls an action directly.
 */
import { revalidatePath } from "next/cache";
import { mockShops, mockSupplierRecords, mockUser } from "@/lib/mock/data";
import { mockStock } from "@/lib/mock/stock";
import { supplierStore } from "@/lib/suppliers/store";
import { todayLocal } from "@/lib/utils/dates";
import { nextId, nowISO } from "@/lib/stock";
import { balanceOf, dueDateFor, type PaymentMethod, type SupplierPurchase } from "@/lib/suppliers";
import { can } from "@/lib/users";

export type SupplierActionResult = { ok: true; id: string } | { ok: false; error: string };
const fail = (error: string): SupplierActionResult => ({ ok: false, error });

function refresh() {
  revalidatePath("/suppliers", "layout");
  revalidatePath("/stock", "layout");
  revalidatePath("/dashboard");
}

export interface PurchaseInput {
  supplierId: string;
  shopId: string;
  /** yyyy-mm-dd */
  date: string;
  lines: { productId: string; quantity: number; unitCost: number }[];
  notes: string;
  /** true = the goods came with the order, add them to stock now */
  receivedNow: boolean;
}

export interface SupplierPaymentInput {
  purchaseId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  reference: string;
  /** File names and sizes. Django: send the files themselves as multipart/form-data */
  attachments?: { name: string; sizeKb: number }[];
}

/** Adds the order's quantities to stock, updates each product's cost and logs a "Purchase" stock movement. */
function receiveGoods(po: SupplierPurchase) {
  const by = mockUser.fullName;
  for (const line of po.lines ?? []) {
    const product = mockStock.products.find((p) => p.id === line.productId);
    if (!product) continue;
    const previous = product.quantity;
    product.quantity = previous + line.quantity;
    product.purchasePrice = line.unitCost; // latest cost price from this supplier
    mockStock.movements.push({
      id: nextId("MOV", mockStock.movements.map((m) => m.id), 5),
      at: nowISO(),
      productId: product.id,
      shopId: product.shopId,
      type: "Purchase",
      previous,
      change: line.quantity,
      newQuantity: product.quantity,
      reference: po.id,
      by,
    });
  }
  po.received = true;
  po.receivedAt = nowISO();
  po.receivedBy = by;
}

export async function createPurchase(input: PurchaseInput): Promise<SupplierActionResult> {
  // Django: POST /api/purchases/
  const supplier = mockSupplierRecords.find((s) => s.id === input.supplierId);
  if (!supplier) return fail("Choose a supplier.");
  if (supplier.status !== "Active") return fail(`${supplier.name} is inactive. Make them active before ordering.`);
  const shop = mockShops.find((s) => s.id === input.shopId);
  if (!shop) return fail("Choose the shop the goods are for.");
  if (!input.date) return fail("Enter the order date.");
  if (input.date > todayLocal()) return fail("The order date can't be in the future.");
  if (input.lines.length === 0) return fail("Add at least one product.");

  const lines = [];
  for (const l of input.lines) {
    const product = mockStock.products.find((p) => p.id === l.productId);
    if (!product) return fail("One of the products no longer exists.");
    if (product.shopId !== shop.id) return fail(`${product.name} isn't stocked at ${shop.name}.`);
    if (!Number.isInteger(l.quantity) || l.quantity <= 0) return fail(`Enter a whole quantity above 0 for ${product.name}.`);
    if (!(l.unitCost > 0)) return fail(`Enter the cost price for ${product.name}.`);
    lines.push({ productId: product.id, name: product.name, quantity: l.quantity, unitCost: l.unitCost });
  }
  if (new Set(lines.map((l) => l.productId)).size !== lines.length) return fail("Each product can only be on the order once.");

  const po: SupplierPurchase = {
    id: nextId("PO", supplierStore.purchases.map((p) => p.id), 4),
    supplierId: supplier.id,
    date: input.date,
    dueDate: dueDateFor(supplier.paymentTerms, input.date),
    shop: shop.name,
    shopId: shop.id,
    items: lines.reduce((s, l) => s + l.quantity, 0),
    total: Math.round(lines.reduce((s, l) => s + l.quantity * l.unitCost, 0) * 100) / 100,
    paid: 0,
    status: "Pending",
    lines,
    received: false,
    notes: input.notes.trim() || undefined,
    createdBy: mockUser.fullName,
  };
  if (input.receivedNow) receiveGoods(po);
  supplierStore.purchases.push(po);
  refresh();
  return { ok: true, id: po.id };
}

export async function receivePurchase(purchaseId: string): Promise<SupplierActionResult> {
  // Django: POST /api/purchases/{id}/receive/
  const po = supplierStore.purchases.find((p) => p.id === purchaseId);
  if (!po) return fail("Purchase order not found.");
  if (po.received !== false) return fail(`${po.id} was already received.`);
  receiveGoods(po);
  refresh();
  return { ok: true, id: po.id };
}

export async function recordSupplierPayment(input: SupplierPaymentInput): Promise<SupplierActionResult> {
  // Django: POST /api/supplier-payments/
  const po = supplierStore.purchases.find((p) => p.id === input.purchaseId);
  if (!po) return fail("Choose a purchase order.");
  const balance = balanceOf(po);
  if (balance <= 0) return fail(`${po.id} is already fully paid.`);
  if (!(input.amount > 0)) return fail("Enter an amount greater than 0.");
  if (input.amount > balance + 0.001) return fail(`The amount can't be more than the balance of LKR ${balance.toFixed(2)}.`);
  if (!input.date) return fail("Enter the payment date.");
  if (input.date > todayLocal()) return fail("The payment date can't be in the future.");
  if (input.date < po.date) return fail(`The payment can't be before the order date (${po.date}).`);
  if (input.method !== "Cash" && !input.reference.trim()) {
    return fail(input.method === "Cheque" ? "Enter the cheque number." : "Enter the transfer reference.");
  }

  const files = input.attachments ?? [];
  if (files.length && !can(mockUser, "suppliers.documents.add"))
    return fail("You don't have permission to attach payment slips. Remove them and save again.");
    if (files.length > 5) return fail("Attach up to 5 files.");
    if (files.some((f) => f.sizeKb > 10 * 1024)) return fail("Each file must be 10 MB or smaller.");

  const payment = {
    id: nextId("PAY", supplierStore.payments.map((p) => p.id), 3),
    supplierId: po.supplierId,
    purchaseId: po.id,
    date: input.date,
    amount: Math.round(input.amount * 100) / 100,
    method: input.method,
    reference: input.reference.trim() || undefined,
    attachments: files.length ? files : undefined,
    recordedBy: mockUser.fullName,
  };
  supplierStore.payments.push(payment);
  po.paid = Math.round((po.paid + payment.amount) * 100) / 100;
  refresh();
  return { ok: true, id: payment.id };
}