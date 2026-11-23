/**
 * Sales rules shared by the pages, forms and server actions (safe to use in the browser).
 *
 * Draft  → not finished: doesn't count in reports and doesn't touch stock.
 * Saved  → final: counts straight away and deducts stock for its items.
 * Void   → cancelled with a reason: stock goes back, it no longer counts.
 * Review → a manager's check after saving (Not reviewed / Reviewed / Needs attention). It never blocks anything.
 */
import type { CurrentUser, ReviewState, SaleLine, SalesKind, SalesRecord, SalesStatus } from "@/types";

export const SALES_STATUSES: SalesStatus[] = ["Draft", "Saved", "Void"];
export const REVIEW_STATES: ReviewState[] = ["Not reviewed", "Reviewed", "Needs attention"];

export const reviewOf = (r: Pick<SalesRecord, "review">): ReviewState => r.review ?? "Not reviewed";
export const kindOf = (r: Pick<SalesRecord, "kind">): SalesKind => r.kind ?? "Daily summary";

/**
 * Only Saved daily summaries count in sales totals, reports and the dashboard.
 * Bills (New sale) only take products out of stock — the day's money is in the daily summary,
 * so counting bills too would add the same sales twice.
 */
export const isCounted = (r: Pick<SalesRecord, "status" | "kind">) =>
  r.status === "Saved" && kindOf(r) === "Daily summary";

export const linesTotal = (lines: Pick<SaleLine, "quantity" | "unitPrice">[] = []) =>
  Math.round(lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0) * 100) / 100;

/** Can this user review sales (mark as reviewed / needs attention)? */
export const canReviewSales = (user: CurrentUser) =>
  user.permissions === "*" || user.permissions.includes("review_sales");

/**
 * How much stock each product must lose to go from the old lines to the new ones.
 * Positive = take from stock (sold more), negative = put back (sold less, removed or voided).
 */
export function stockChanges(oldLines: SaleLine[] = [], newLines: SaleLine[] = []): Map<string, number> {
  const change = new Map<string, number>();
  for (const l of newLines) change.set(l.productId, (change.get(l.productId) ?? 0) + l.quantity);
  for (const l of oldLines) change.set(l.productId, (change.get(l.productId) ?? 0) - l.quantity);
  for (const [id, qty] of change) if (qty === 0) change.delete(id);
  return change;
}

/**
 * Why this user can't edit or void the record, or null if they can.
 * Drafts are always editable. Saved records can be changed on the day they were saved;
 * after that only someone with "Review Sales" (managers / owner) can change them.
 */
export function editBlocker(user: CurrentUser, r: SalesRecord, today: string): string | null {
  if (r.status === "Void") return `${r.id} is void, so it can't be changed.`;
  if (r.status === "Draft" || canReviewSales(user)) return null;
  if (r.savedAt?.slice(0, 10) === today) return null;
  return `${r.id} was saved on an earlier day. Only a manager can change it now — add a note and mention them.`;
}

/**
 * Is someone waiting on this user? True when the record isn't void, someone mentioned them,
 * and they haven't written anything on the record since the last mention.
 */
export function waitingOn(r: Pick<SalesRecord, "thread" | "status">, userId: string): boolean {
  if (r.status === "Void" || !r.thread?.length) return false;
  let lastMention = -1;
  r.thread.forEach((n, i) => {
    if (n.byId !== userId && n.mentions.includes(userId)) lastMention = i;
  });
  if (lastMention < 0) return false;
  return !r.thread.slice(lastMention + 1).some((n) => n.byId === userId);
}
