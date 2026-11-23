"use server";

/**
 * Save, void, delete, review and comment on sales records, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * The rules live here so they hold even if someone calls an action directly.
 *
 * Stock: a Saved record's lines are deducted from stock ("Sale" movements). Editing a Saved
 * record moves only the difference; voiding it puts everything back ("Return" movements).
 */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import type { DailySalesInput, SaleLine, SalesNote, SalesRecord } from "@/types";
import type { AuditAction, AuditChange } from "@/types/users";
import { mockBusinesses, mockShops, mockUser, nextRecordId } from "@/lib/mock/data";
import { mockStock } from "@/lib/mock/stock";
import { mockAudit, mockUsers } from "@/lib/mock/users";
import { mockSettings } from "@/lib/mock/settings";
import { salesStore } from "@/lib/sales/data";
import { todayLocal } from "@/lib/utils/dates";
import { nextId, nowISO } from "@/lib/stock";
import { canReviewSales, editBlocker, reviewOf, stockChanges } from "@/lib/sales";

export type SalesInputPayload = Omit<DailySalesInput, "document">;
export type SalesActionResult = { ok: true; id: string; warnings?: string[] } | { ok: false; error: string };
const fail = (error: string): SalesActionResult => ({ ok: false, error });

/* ---------------- helpers ---------------- */

function refresh(id?: string) {
  revalidatePath("/sales", "layout");
  if (id) revalidatePath(`/sales/${id}`);
  revalidatePath("/stock", "layout");
  revalidatePath("/reports", "layout");
  revalidatePath("/dashboard");
}

async function audit(action: AuditAction, record: SalesRecord, changes: AuditChange[] = [], summary?: string) {
  // Django writes the audit log itself, inside the same transaction as the change.
  const shop = mockShops.find((s) => s.name === record.shop);
  const h = await headers();
  mockAudit.push({
    id: nextId(
      "LOG",
      mockAudit.map((e) => e.id),
      5,
    ),
    at: nowISO(),
    userId: mockUser.id,
    userName: mockUser.fullName,
    businessId: shop?.businessId,
    shopId: shop?.id,
    module: "Sales",
    action,
    recordId: record.id,
    changes,
    summary,
    ip: h.get("x-forwarded-for")?.split(",")[0].trim() || "—",
  });
}

function addNote(record: SalesRecord, text: string, kind: SalesNote["kind"], mentions: string[] = []) {
  const thread = record.thread ?? [];
  thread.push({
    // Based on the highest existing id, not the count, so seeded or removed notes can't cause a clash.
    id: nextId(
      "N",
      thread.map((n) => n.id),
      1,
    ),
    at: nowISO(),
    byId: mockUser.id,
    by: mockUser.fullName,
    text,
    mentions,
    kind,
  });
  record.thread = thread;
}

/** Only real, active users can be mentioned. */
const validMentions = (ids: string[] = []) =>
  Array.from(new Set(ids)).filter((id) => mockUsers.some((u) => u.id === id && u.status === "Active"));

/** The lines with product names filled in, or an error for the first bad line. */
function checkLines(lines: SalesInputPayload["lines"], shopId: string): SaleLine[] | string {
  const out: SaleLine[] = [];
  for (const l of lines ?? []) {
    const product = mockStock.products.find((p) => p.id === l.productId);
    if (!product || product.shopId !== shopId) return "One of the products isn't sold at this shop.";
    if (!product.active) return `${product.name} is inactive and can't be sold.`;
    if (!Number.isInteger(l.quantity) || l.quantity <= 0) return `Enter a whole quantity above 0 for ${product.name}.`;
    if (!(l.unitPrice >= 0)) return `Enter a price for ${product.name}.`;
    if (out.some((x) => x.productId === l.productId)) return `${product.name} is listed twice. Combine the lines.`;
    out.push({ productId: l.productId, name: product.name, quantity: l.quantity, unitPrice: l.unitPrice });
  }
  return out;
}

/**
 * Checks a stock change: warnings for products that would go below zero, or an error
 * when negative stock is turned off in Settings → Stock. Nothing is changed.
 */
function checkStock(change: Map<string, number>): string[] | { error: string } {
  const warnings: string[] = [];
  for (const [productId, take] of change) {
    const p = mockStock.products.find((x) => x.id === productId);
    if (!p || take <= 0 || p.quantity - take >= 0) continue;
    if (!mockSettings.allowNegativeStock) {
      return { error: `Only ${p.quantity} of ${p.name} in stock. Sell less or receive stock first.` };
    }
    warnings.push(`${p.name}: only ${p.quantity} in stock, now ${p.quantity - take}.`);
  }
  return warnings;
}

/** Applies a stock change: positive = sold ("Sale"), negative = put back ("Return"). */
function moveStock(change: Map<string, number>, reference: string) {
  for (const [productId, take] of change) {
    const p = mockStock.products.find((x) => x.id === productId);
    if (!p) continue;
    const previous = p.quantity;
    p.quantity = previous - take;
    mockStock.movements.push({
      id: nextId(
        "MOV",
        mockStock.movements.map((m) => m.id),
        5,
      ),
      at: nowISO(),
      productId,
      shopId: p.shopId,
      type: take > 0 ? "Sale" : "Return",
      previous,
      change: -take,
      newQuantity: p.quantity,
      reference,
      by: mockUser.fullName,
    });
  }
}

const FIELD_LABELS: [keyof SalesRecord, string][] = [
  ["date", "Sales date"],
  ["shop", "Shop"],
  ["cash", "Cash"],
  ["card", "Card"],
  ["other", "Other"],
  ["method", "Payment method"],
  ["refund", "Refund"],
  ["txns", "Transactions"],
  ["status", "Status"],
];

const linesText = (lines: SaleLine[] = []) => lines.map((l) => `${l.name} × ${l.quantity}`).join(", ") || "none";

/* ---------------- actions ---------------- */

/**
 * Create (no id) or update (with id) a sales record.
 * `submit` true = Save (final), false = Save as draft. Changing a Saved record needs a `reason`.
 * Django: POST /api/sales/ and PATCH /api/sales/{id}/
 */
export async function saveSalesRecord(
  input: SalesInputPayload,
  id?: string,
  reason = "",
): Promise<SalesActionResult> {
  const shop = mockShops.find((s) => s.id === input.shopId);
  const business = shop && mockBusinesses.find((b) => b.id === shop.businessId);
  if (!shop || !business) return fail("Choose a valid business and shop.");

  const existing = id ? salesStore.find((r) => r.id === id) : undefined;
  if (id && !existing) return fail(`${id} no longer exists.`);
  const today = todayLocal();
  if (existing) {
    const blocker = editBlocker(mockUser, existing, today);
    if (blocker) return fail(blocker);
    if (existing.status === "Saved" && !input.submit) return fail("A saved record can't go back to draft.");
    if (existing.status === "Saved" && reason.trim().length < 3) return fail("Give a reason for the change.");
  }

  // ---- check the figures ----
  if (!input.date) return fail("Choose a sales date.");
  if (input.date > today) return fail("The sales date can't be in the future.");
  const amounts = [input.cash, input.card, input.other, input.refund];
  if (amounts.some((n) => !Number.isFinite(n) || n < 0)) return fail("Amounts can't be negative.");
  if (!Number.isInteger(input.txns) || input.txns < 0) return fail("Enter the number of transactions.");
  if (input.refund > input.cash + input.card + input.other) return fail("Refunds can't be more than total sales.");

  const kind = input.kind ?? existing?.kind ?? "Daily summary";
  if (kind === "Daily summary") {
    const duplicate = salesStore.some(
      (r) =>
        r.id !== id &&
        (r.kind ?? "Daily summary") === "Daily summary" &&
        r.status !== "Void" &&
        r.shop === shop.name &&
        r.biz === business.name &&
        r.date === input.date,
    );
    if (duplicate) return fail(`A daily summary already exists for ${shop.name} on this date.`);
  }

  const lines = checkLines(input.lines, shop.id);
  if (typeof lines === "string") return fail(lines);
  if (existing?.status === "Saved" && existing.lines?.length && existing.shop !== shop.name) {
    return fail("The shop can't be changed on a saved record with items. Void it and enter it again.");
  }

  // ---- stock: the difference between what was deducted and what should be deducted now ----
  const recordId = existing?.id ?? nextRecordId(salesStore, shop.id);
  const before = existing?.status === "Saved" ? (existing.lines ?? []) : [];
  const change = stockChanges(before, input.submit ? lines : []);
  const warnings = checkStock(change);
  if ("error" in warnings) return fail(warnings.error);
  moveStock(change, recordId);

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
    kind,
    // Forms that don't send a method (e.g. editing totals) keep the one already saved
    method: input.method !== undefined ? input.method.trim().slice(0, 30) || undefined : existing?.method,
    lines: lines.length ? lines : undefined,
    status: input.submit ? ("Saved" as const) : ("Draft" as const),
  };

  if (!existing) {
    const record: SalesRecord = {
      id: recordId,
      by: mockUser.fullName,
      ...fields,
      savedAt: input.submit ? nowISO() : undefined,
    };
    salesStore.push(record);
    await audit("Create", record, [], `${kind} ${input.submit ? "saved" : "saved as draft"}`);
    refresh(record.id);
    return { ok: true, id: record.id, warnings };
  }

  // ---- update: work out what changed, for the record's history and the audit log ----
  const show = (r: Partial<SalesRecord>, key: keyof SalesRecord) => String(r[key] ?? "");
  const changes: AuditChange[] = FIELD_LABELS.filter(([key]) => show(existing, key) !== show(fields, key)).map(
    ([key, label]) => ({ field: label, from: show(existing, key), to: show(fields, key) }),
  );
  if (linesText(existing.lines) !== linesText(lines)) {
    changes.push({ field: "Items", from: linesText(existing.lines), to: linesText(lines) });
  }
  const wasSaved = existing.status === "Saved";
  Object.assign(existing, fields);
  if (input.submit && !existing.savedAt) existing.savedAt = nowISO();

  if (wasSaved) {
    const wasReviewed = reviewOf(existing) !== "Not reviewed";
    const what = changes.map((c) => `${c.field} ${c.from} → ${c.to}`).join("; ") || "no figures changed";
    addNote(existing, `Edited: ${reason.trim()} (${what})${wasReviewed ? ". Review reset." : ""}`, "change");
    if (wasReviewed) {
      existing.review = "Not reviewed";
      existing.reviewedBy = undefined;
      existing.reviewedAt = undefined;
    }
  }
  await audit("Update", existing, changes, wasSaved ? `Reason: ${reason.trim()}` : undefined);
  refresh(existing.id);
  return { ok: true, id: existing.id, warnings };
}

/** Cancel a Saved record: stock goes back and it stops counting. Django: POST /api/sales/{id}/void/ */
export async function voidSalesRecord(id: string, reason: string): Promise<SalesActionResult> {
  const record = salesStore.find((r) => r.id === id);
  if (!record) return fail(`${id} no longer exists.`);
  if (record.status !== "Saved") return fail("Only saved records can be voided. Drafts can be deleted.");
  const blocker = editBlocker(mockUser, record, todayLocal());
  if (blocker) return fail(blocker);
  if (reason.trim().length < 3) return fail("Give a reason for voiding.");

  moveStock(stockChanges(record.lines ?? [], []), record.id);
  record.status = "Void";
  record.voidReason = reason.trim();
  addNote(record, `Voided: ${reason.trim()}`, "change");
  await audit("Void", record, [{ field: "Status", from: "Saved", to: "Void" }], `Reason: ${reason.trim()}`);
  refresh(record.id);
  return { ok: true, id };
}

/** Drafts only — Saved records are voided instead, so the history stays. Django: DELETE /api/sales/{id}/ */
export async function deleteSalesRecord(id: string): Promise<SalesActionResult> {
  const index = salesStore.findIndex((r) => r.id === id);
  if (index === -1) return { ok: true, id };
  const record = salesStore[index];
  if (record.status !== "Draft") return fail("Only drafts can be deleted. Void a saved record instead.");
  salesStore.splice(index, 1);
  await audit("Delete", record, [], "Draft deleted");
  refresh();
  return { ok: true, id };
}

/**
 * Mark a Saved record as Reviewed or Needs attention. A note is required for Needs attention.
 * Django: POST /api/sales/{id}/review/
 */
export async function reviewSalesRecord(
  id: string,
  state: "Reviewed" | "Needs attention",
  note = "",
  mentions: string[] = [],
): Promise<SalesActionResult> {
  if (!canReviewSales(mockUser)) return fail("You don't have permission to review sales.");
  const record = salesStore.find((r) => r.id === id);
  if (!record) return fail(`${id} no longer exists.`);
  if (record.status !== "Saved") return fail("Only saved records can be reviewed.");
  if (state === "Needs attention" && note.trim().length < 3) return fail("Say what needs attention.");

  const from = reviewOf(record);
  record.review = state;
  record.reviewedBy = mockUser.fullName;
  record.reviewedAt = nowISO();
  const label = state === "Reviewed" ? "Marked as reviewed" : "Marked as needs attention";
  addNote(record, note.trim() ? `${label}: ${note.trim()}` : label, "review", validMentions(mentions));
  await audit("Review", record, [{ field: "Review", from, to: state }], note.trim() || undefined);
  refresh(record.id);
  return { ok: true, id };
}

/** Add a note (with optional @mentions) to any record. Django: POST /api/sales/{id}/notes/ */
export async function addSalesNote(id: string, text: string, mentions: string[] = []): Promise<SalesActionResult> {
  const record = salesStore.find((r) => r.id === id);
  if (!record) return fail(`${id} no longer exists.`);
  if (!text.trim()) return fail("Write a note first.");
  if (text.length > 1000) return fail("Keep the note under 1,000 characters.");
  addNote(record, text.trim(), "note", validMentions(mentions));
  await audit("Note", record, [], text.trim().slice(0, 120));
  refresh(record.id);
  return { ok: true, id };
}