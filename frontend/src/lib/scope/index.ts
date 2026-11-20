/**
 * The Business / Shop scope chosen in the top bar.
 * Stored in a cookie so server pages can filter their data and the choice survives reloads.
 * Pure helpers only — safe to import from client and server code.
 */
import type { Business, SalesRecord, Shop } from "@/types";

export const SCOPE_COOKIE = "rc-scope";

/** "all" or an id. */
export interface Scope {
  businessId: string;
  shopId: string;
}

export const ALL_SCOPE: Scope = { businessId: "all", shopId: "all" };

/** Cookie value → scope, dropping ids that don't exist (or a shop outside the chosen business). */
export function parseScope(raw: string | undefined, shops: Shop[]): Scope {
  const [b = "all", s = "all"] = decodeURIComponent(raw ?? "").split("|");
  const shop = shops.find((x) => x.id === s);
  const businessId = b === "all" || shops.some((x) => x.businessId === b) ? b : "all";
  const shopId = shop && (businessId === "all" || shop.businessId === businessId) ? s : "all";
  return { businessId, shopId };
}

export const serializeScope = (scope: Scope) => encodeURIComponent(`${scope.businessId}|${scope.shopId}`);

export const isAllScope = (scope: Scope) => scope.businessId === "all" && scope.shopId === "all";

/** Is this business / shop inside the scope? */
export function inScope(scope: Scope, row: { businessId?: string; shopId?: string }): boolean {
  if (scope.shopId !== "all") return row.shopId === scope.shopId;
  if (scope.businessId !== "all") return row.businessId === scope.businessId;
  return true;
}

export const scopeShops = <T extends { id: string; businessId: string }>(shops: T[], scope: Scope) =>
  shops.filter((s) => inScope(scope, { businessId: s.businessId, shopId: s.id }));

export const scopeBusinesses = (businesses: Business[], scope: Scope) =>
  scope.businessId === "all" ? businesses : businesses.filter((b) => b.id === scope.businessId);

/** Rows that carry a shopId; the business is looked up from the shop. */
export function scopeByShop<T extends { shopId: string }>(rows: T[], scope: Scope, shops: Shop[]): T[] {
  if (isAllScope(scope)) return rows;
  const allowed = new Set(scopeShops(shops, scope).map((s) => s.id));
  return rows.filter((r) => allowed.has(r.shopId));
}

/** Sales records store business and shop names, not ids. */
export function scopeSales(rows: SalesRecord[], scope: Scope, shops: Shop[], businesses: Business[]): SalesRecord[] {
  if (isAllScope(scope)) return rows;
  const bizName = new Map(businesses.map((b) => [b.id, b.name]));
  const allowed = new Set(scopeShops(shops, scope).map((s) => `${bizName.get(s.businessId)}|${s.name}`));
  return rows.filter((r) => allowed.has(`${r.biz}|${r.shop}`));
}

/** A promotion is in scope if it runs in every shop or in at least one shop in scope. */
export function scopePromotions<T extends { allShops: boolean; shopIds: string[] }>(rows: T[], scope: Scope, shops: Shop[]): T[] {
  if (isAllScope(scope)) return rows;
  const allowed = new Set(scopeShops(shops, scope).map((s) => s.id));
  return rows.filter((p) => p.allShops || p.shopIds.some((id) => allowed.has(id)));
}
