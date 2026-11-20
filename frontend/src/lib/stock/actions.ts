"use server";

/**
 * Create / update / delete for products, stock adjustments and barcodes, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * Business rules live here so they hold even if someone calls an action directly.
 */
import { revalidatePath } from "next/cache";
import type {
  AdjustmentInput,
  BarcodeInput,
  MovementType,
  Product,
  ProductBarcode,
  ProductInput,
  StockAdjustment,
} from "@/types/index";
import { mockStock } from "@/lib/mock/stock";
import { mockShops, mockUser } from "@/lib/mock/data";
import { guessFormat, validateBarcode } from "@/lib/stock/barcode";
import { nextId, nowISO } from "@/lib/stock";

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });

function refresh() {
  revalidatePath("/stock", "layout");
}

/* ---------------- helpers ---------------- */

function barcodeInUse(value: string, ignoreProductId?: string) {
  const v = value.trim();
  return (
    mockStock.barcodes.some((b) => b.value === v && b.productId !== ignoreProductId) ||
    mockStock.products.some((p) => p.barcode === v && p.id !== ignoreProductId)
  );
}

/** Keeps product.barcode equal to its active primary barcode. */
function syncProductBarcode(productId: string) {
  const product = mockStock.products.find((p) => p.id === productId);
  if (!product) return;
  const primary = mockStock.barcodes.find((b) => b.productId === productId && b.primary && b.active);
  product.barcode = primary?.value;
}

function addBarcode(productId: string, value: string, source: ProductBarcode["source"], makePrimary: boolean) {
  const hasPrimary = mockStock.barcodes.some((b) => b.productId === productId && b.primary && b.active);
  const primary = makePrimary || !hasPrimary;
  if (primary) mockStock.barcodes.forEach((b) => b.productId === productId && (b.primary = false));
  const record: ProductBarcode = {
    id: nextId("BC", mockStock.barcodes.map((b) => b.id), 4),
    value: value.trim(),
    productId,
    format: guessFormat(value),
    source,
    primary,
    active: true,
    createdAt: nowISO(),
  };
  mockStock.barcodes.push(record);
  syncProductBarcode(productId);
  return record;
}

function recordMovement(m: {
  productId: string;
  shopId: string;
  type: MovementType;
  previous: number;
  change: number;
  reference: string;
}) {
  mockStock.movements.push({
    id: nextId("MOV", mockStock.movements.map((x) => x.id), 5),
    at: nowISO(),
    newQuantity: m.previous + m.change,
    by: mockUser.fullName,
    ...m,
  });
}

function validateProduct(input: ProductInput, ignoreId?: string): string | null {
  if (!input.code.trim()) return "Enter a product code.";
  if (!input.name.trim()) return "Enter a product name.";
  if (!input.category) return "Choose a category.";
  if (!mockShops.some((s) => s.id === input.shopId)) return "Choose a shop.";
  const code = input.code.trim().toLowerCase();
  if (mockStock.products.some((p) => p.id !== ignoreId && p.code.toLowerCase() === code)) {
    return "Another product already uses this code.";
  }
  if (input.purchasePrice < 0 || input.sellingPrice < 0) return "Prices can't be negative.";
  if (input.sellingPrice < input.purchasePrice) return "Selling price can't be below the purchase price.";
  if (input.reorderLevel < 0) return "Reorder level can't be negative.";
  if (input.barcode.trim()) {
    const err = validateBarcode(input.barcode, guessFormat(input.barcode));
    if (err) return err;
    if (barcodeInUse(input.barcode, ignoreId)) return "Another product already uses this barcode.";
  }
  return null;
}

/* ---------------- products ---------------- */

export async function createProduct(input: ProductInput): Promise<ActionResult> {
  // Django: POST /api/products/  (send FormData if input.image is set)
  const error = validateProduct(input);
  if (error) return fail(error);
  if (input.initialQuantity < 0 || !Number.isInteger(input.initialQuantity)) {
    return fail("Initial stock must be a whole number, 0 or more.");
  }

  const shop = mockShops.find((s) => s.id === input.shopId)!;
  const product: Product = {
    id: nextId("PRD", mockStock.products.map((p) => p.id), 4),
    code: input.code.trim(),
    name: input.name.trim(),
    category: input.category,
    unit: input.unit,
    description: input.description.trim() || undefined,
    purchasePrice: input.purchasePrice,
    sellingPrice: input.sellingPrice,
    reorderLevel: input.reorderLevel,
    quantity: input.initialQuantity,
    businessId: shop.businessId,
    shopId: shop.id,
    active: input.active,
    createdAt: nowISO(),
    createdBy: mockUser.fullName,
  };
  mockStock.products.push(product);

  if (input.barcode.trim()) {
    const generated = /^RC-[A-Z]{2}-\d{6}$/.test(input.barcode.trim());
    addBarcode(product.id, input.barcode, generated ? "Generated" : "Existing", true);
  }
  if (product.quantity > 0) {
    recordMovement({
      productId: product.id,
      shopId: product.shopId,
      type: "Adjustment",
      previous: 0,
      change: product.quantity,
      reference: "Opening stock",
    });
  }
  refresh();
  return { ok: true, id: product.id };
}

export async function updateProduct(id: string, input: ProductInput): Promise<ActionResult> {
  // Django: PATCH /api/products/<id>/
  const product = mockStock.products.find((p) => p.id === id);
  if (!product) return fail("Product not found.");
  const error = validateProduct(input, id);
  if (error) return fail(error);

  const shop = mockShops.find((s) => s.id === input.shopId)!;
  Object.assign(product, {
    code: input.code.trim(),
    name: input.name.trim(),
    category: input.category,
    unit: input.unit,
    description: input.description.trim() || undefined,
    purchasePrice: input.purchasePrice,
    sellingPrice: input.sellingPrice,
    reorderLevel: input.reorderLevel,
    businessId: shop.businessId,
    shopId: shop.id,
    active: input.active,
  });
  // Quantity is never edited here — stock only changes through adjustments, so it stays audited.

  const value = input.barcode.trim();
  if (value && value !== product.barcode) {
    const existing = mockStock.barcodes.find((b) => b.productId === id && b.value === value);
    if (existing) {
      mockStock.barcodes.forEach((b) => b.productId === id && (b.primary = false));
      existing.primary = true;
      existing.active = true;
      syncProductBarcode(id);
    } else {
      const generated = /^RC-[A-Z]{2}-\d{6}$/.test(value);
      addBarcode(id, value, generated ? "Generated" : "Existing", true);
    }
  }
  refresh();
  return { ok: true, id };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  // Django: DELETE /api/products/<id>/
  const index = mockStock.products.findIndex((p) => p.id === id);
  if (index === -1) return fail("Product not found.");
  if (mockStock.products[index].quantity > 0) {
    return fail("This product still has stock. Adjust it to 0 first, or set it to Inactive instead.");
  }
  mockStock.products.splice(index, 1);
  mockStock.barcodes = mockStock.barcodes.filter((b) => b.productId !== id);
  // Movement history is kept on purpose, for the audit trail.
  refresh();
  return { ok: true, id };
}

/* ---------------- stock adjustments ---------------- */

export async function createAdjustment(input: AdjustmentInput): Promise<ActionResult> {
  // Django: POST /api/stock-adjustments/  (the API should update the quantity and log the movement)
  const product = mockStock.products.find((p) => p.id === input.productId);
  if (!product) return fail("Choose a product.");
  if (!input.reason) return fail("Choose a reason.");
  if (!Number.isInteger(input.quantity) || input.quantity < 0) return fail("Quantity must be a whole number.");

  const previous = product.quantity;
  let change: number;
  if (input.type === "Stock In") change = input.quantity;
  else if (input.type === "Stock Out") change = -input.quantity;
  else change = input.quantity - previous; // Correction: quantity is the counted stock

  if (input.type !== "Correction" && input.quantity === 0) return fail("Enter a quantity above 0.");
  if (change === 0) return fail("The counted quantity is the same as the current stock — nothing to adjust.");
  if (previous + change < 0) return fail(`Only ${previous} in stock — you can't remove ${-change}.`);

  const adjustment: StockAdjustment = {
    id: nextId("ADJ", mockStock.adjustments.map((a) => a.id), 4),
    at: nowISO(),
    productId: product.id,
    shopId: product.shopId,
    type: input.type,
    previous,
    change,
    newQuantity: previous + change,
    reason: input.reason,
    reference: input.reference.trim() || undefined,
    notes: input.notes.trim() || undefined,
    by: mockUser.fullName,
  };
  mockStock.adjustments.push(adjustment);
  product.quantity = adjustment.newQuantity;

  const type: MovementType =
    input.reason === "Purchase received" ? "Purchase" : input.reason === "Transfer" ? "Transfer" : "Adjustment";
  recordMovement({
    productId: product.id,
    shopId: product.shopId,
    type,
    previous,
    change,
    reference: type === "Adjustment" ? adjustment.id : (adjustment.reference ?? adjustment.id),
  });
  refresh();
  return { ok: true, id: adjustment.id };
}

/* ---------------- barcodes ---------------- */

export async function createBarcode(input: BarcodeInput): Promise<ActionResult> {
  // Django: POST /api/barcodes/
  if (!mockStock.products.some((p) => p.id === input.productId)) return fail("Choose a product.");
  const error = validateBarcode(input.value, input.format);
  if (error) return fail(error);
  if (barcodeInUse(input.value)) return fail("This barcode is already registered.");

  const record = addBarcode(input.productId, input.value, input.source, input.makePrimary);
  record.format = input.format;
  refresh();
  return { ok: true, id: record.id };
}

export async function setPrimaryBarcode(id: string): Promise<ActionResult> {
  // Django: POST /api/barcodes/<id>/make-primary/
  const record = mockStock.barcodes.find((b) => b.id === id);
  if (!record) return fail("Barcode not found.");
  mockStock.barcodes.forEach((b) => b.productId === record.productId && (b.primary = false));
  record.primary = true;
  record.active = true;
  syncProductBarcode(record.productId);
  refresh();
  return { ok: true, id };
}

export async function setBarcodeActive(id: string, active: boolean): Promise<ActionResult> {
  // Django: PATCH /api/barcodes/<id>/ { active }
  const record = mockStock.barcodes.find((b) => b.id === id);
  if (!record) return fail("Barcode not found.");
  record.active = active;
  if (!active && record.primary) {
    record.primary = false;
    const next = mockStock.barcodes.find((b) => b.productId === record.productId && b.active && b.id !== id);
    if (next) next.primary = true;
  }
  syncProductBarcode(record.productId);
  refresh();
  return { ok: true, id };
}

export async function deleteBarcode(id: string): Promise<ActionResult> {
  // Django: DELETE /api/barcodes/<id>/
  const record = mockStock.barcodes.find((b) => b.id === id);
  if (!record) return fail("Barcode not found.");
  mockStock.barcodes = mockStock.barcodes.filter((b) => b.id !== id);
  if (record.primary) {
    const next = mockStock.barcodes.find((b) => b.productId === record.productId && b.active);
    if (next) next.primary = true;
  }
  syncProductBarcode(record.productId);
  refresh();
  return { ok: true, id };
}