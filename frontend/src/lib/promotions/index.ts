import type { Shop } from "@/types";
import type { Product } from "@/types/index";
import type { DiscountType, Promotion, PromotionInput, PromotionStatus } from "@/types/index";
import { formatMoney, todayLocal } from "@/lib/stock";

export type Lookup = {
  shopLabel: (shopId: string) => string;
  businessName: (businessId: string) => string;
};

export const PROMOTION_PAGE_SIZE = 10;
export const DISCOUNT_TYPES: DiscountType[] = ["Percentage", "Fixed Amount", "Special Price"];
export const PROMOTION_STATUSES: PromotionStatus[] = ["Draft", "Upcoming", "Active", "Expired", "Inactive"];
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

function formatDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Draft and Inactive are what was saved; an Active promotion depends on today's date. */
export function promotionStatus(
  p: Pick<Promotion, "status" | "startDate" | "endDate">,
  today = todayLocal(),
): PromotionStatus {
  if (p.status !== "Active") return p.status;
  if (today < p.startDate) return "Upcoming";
  if (today > p.endDate) return "Expired";
  return "Active";
}

/** "10%", "LKR 150", "LKR 2,999" */
export function discountValueLabel(type: DiscountType, value: number): string {
  if (type === "Percentage") return `${value}%`;
  return `LKR ${formatMoney(value).replace(/\.00$/, "")}`;
}

/** "10% off", "LKR 150 off", "Now LKR 2,999" */
export function discountHeadline(type: DiscountType, value: number): string {
  if (type === "Special Price") return `Now ${discountValueLabel(type, value)}`;
  return `${discountValueLabel(type, value)} off`;
}

/** "All shops", "Ransiri Holdings (all)", "Digi Mobile (Pvt) Ltd – Negombo Mobile Zone", "3 shops" */
export function appliesToLabel(p: Pick<Promotion, "allShops" | "shopIds">, shops: Shop[], lookup: Lookup): string {
  if (p.allShops || p.shopIds.length === 0) return "All shops";
  if (p.shopIds.length === 1) return lookup.shopLabel(p.shopIds[0]);
  const businessIds = new Set(shops.filter((s) => p.shopIds.includes(s.id)).map((s) => s.businessId));
  if (businessIds.size === 1) {
    const [businessId] = [...businessIds];
    const all = shops.filter((s) => s.businessId === businessId).every((s) => p.shopIds.includes(s.id));
    if (all) return `${lookup.businessName(businessId)} (all)`;
  }
  return `${p.shopIds.length} shops`;
}

/** "Beverages", "2 products", "Beverages + 1 product", "All products" */
export function productScopeLabel(p: Pick<Promotion, "productIds" | "categories">): string {
  const parts: string[] = [];
  if (p.categories.length) parts.push(p.categories.join(", "));
  if (p.productIds.length) parts.push(`${p.productIds.length} product${p.productIds.length === 1 ? "" : "s"}`);
  return parts.length ? parts.join(" + ") : "All products";
}

/** "21–23 Nov 2026", "25 Oct – 10 Nov 2026", "28 Dec 2026 – 03 Jan 2027" */
export function dateRangeLabel(start: string, end: string): string {
  if (!start || !end) return "Set dates";
  const [s, e] = [formatDate(start), formatDate(end)];
  if (start === end) return s;
  if (start.slice(0, 7) === end.slice(0, 7)) return `${s.slice(0, 2)}–${e}`;
  if (start.slice(0, 4) === end.slice(0, 4)) return `${s.slice(0, 6)} – ${e}`;
  return `${s} – ${e}`;
}

/** Active products this promotion applies to. */
export function productsInPromotion(
  p: Pick<Promotion, "allShops" | "shopIds" | "productIds" | "categories">,
  products: Product[],
): Product[] {
  const everything = p.productIds.length === 0 && p.categories.length === 0;
  return products.filter(
    (prod) =>
      prod.active &&
      (p.allShops || p.shopIds.includes(prod.shopId)) &&
      (everything || p.productIds.includes(prod.id) || p.categories.includes(prod.category)),
  );
}

/** A saved promotion as form input — used to pre-fill the edit form and to re-check before publishing. */
export function promotionToInput(p: Promotion): PromotionInput {
  return {
    code: p.code,
    name: p.name,
    description: p.description ?? "",
    type: p.type,
    value: p.value,
    minSpend: p.minSpend ?? null,
    usageLimit: p.usageLimit ?? null,
    productIds: p.productIds,
    categories: p.categories,
    allShops: p.allShops,
    shopIds: p.shopIds,
    startDate: p.startDate,
    endDate: p.endDate,
    status: p.status,
    notes: p.notes ?? "",
  };
}

/** Code: 3–20 capital letters or numbers. */
export const normaliseCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");

export interface PromotionCheck {
  type: "ok" | "warn" | "err";
  text: string;
}

/**
 * The rules for a promotion. The form shows these as a live checklist and the
 * server actions refuse to save while any "err" remains.
 */
export function checkPromotion(
  input: PromotionInput,
  ctx: { promotions: Promotion[]; products: Product[]; editing?: Promotion; today?: string },
): PromotionCheck[] {
  const list: PromotionCheck[] = [];
  const add = (type: PromotionCheck["type"], text: string) => list.push({ type, text });
  const isDraft = input.status === "Draft";

  const code = normaliseCode(input.code);
  if (!code) add("err", "Enter a promotion code");
  else if (!/^[A-Z0-9-]{3,20}$/.test(code)) add("err", "Code must be 3–20 letters, numbers or dashes");
  else if (ctx.promotions.some((p) => p.id !== ctx.editing?.id && p.code === code))
    add("err", "Another promotion already uses this code");
  else add("ok", "Promotion code is unique");

  if (!input.name.trim()) add("err", "Enter a promotion name");
  // Everything above is needed even for a draft; everything below may wait until it's published.
  const coreCount = list.length;

  if (!(input.value > 0)) add("err", "Enter a discount value above 0");
  else if (input.type === "Percentage" && input.value > 100) add("err", "A percentage can't be more than 100");
  else if (input.type === "Percentage" && input.value > 50)
    add("warn", `${input.value}% is a large discount — check it's right`);
  else add("ok", `Discount: ${discountHeadline(input.type, input.value)}`);

  if (input.minSpend !== null && input.minSpend < 0) add("err", "Minimum purchase can't be negative");
  if (input.type === "Fixed Amount" && input.minSpend && input.value >= input.minSpend) {
    add("warn", "The discount is as big as the minimum purchase");
  }

  if (input.usageLimit !== null) {
    if (!Number.isInteger(input.usageLimit) || input.usageLimit < 1)
      add("err", "Usage limit must be a whole number, 1 or more");
    else if (ctx.editing && input.usageLimit < ctx.editing.stats.uses) {
      add("err", `Usage limit can't be below the ${ctx.editing.stats.uses} times already used`);
    }
  }

  if (input.type === "Special Price") {
    if (input.productIds.length === 0) add("err", "Choose the products that get the special price");
    else {
      const chosen = ctx.products.filter((p) => input.productIds.includes(p.id));
      const notCheaper = chosen.filter((p) => input.value >= p.sellingPrice);
      if (notCheaper.length)
        add("warn", `Special price isn't below the normal price of ${notCheaper.map((p) => p.name).join(", ")}`);
    }
  }

  if (!input.allShops && input.shopIds.length === 0) add("err", "Choose at least one shop, or All shops");

  if (!input.startDate || !input.endDate) add("err", "Set a start and end date");
  else if (input.endDate < input.startDate) add("err", "End date is before the start date");
  else if (!isDraft && input.status === "Active" && input.endDate < (ctx.today ?? todayLocal())) {
    add("warn", "The end date has passed — this will show as Expired");
  } else add("ok", `Runs ${dateRangeLabel(input.startDate, input.endDate)}`);

  if (input.status !== "Draft") {
    const covered = productsInPromotion(input, ctx.products).length;
    if (covered === 0) add("warn", "No active products match these products, categories and shops");
    else add("ok", `Applies to ${covered} product${covered === 1 ? "" : "s"}`);
  }
  // A draft can be saved unfinished: its later problems are warnings until it's published.
  if (isDraft) {
    return list.map((c, i) => (i >= coreCount && c.type === "err" ? { ...c, type: "warn" as const } : c));
  }
  return list;
}