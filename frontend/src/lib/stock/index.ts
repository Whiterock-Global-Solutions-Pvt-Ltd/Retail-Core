import type { Business, Product, Shop, StockStatus } from "@/types/index";

export const TIME_ZONE = "Asia/Colombo";
export const PRODUCT_PAGE_SIZE = 10;
export const TABLE_PAGE_SIZE = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// Replace with GET /api/categories/ when the Categories screen is built.
export const CATEGORIES = [
  "Dairy",
  "Beverages",
  "Rice & Grains",
  "Household",
  "Packaged Food",
  "Biscuits",
  "Cookware",
  "Accessories",
];

export const UNITS = ["Piece", "Packet", "kg", "g", "Litre", "Bottle", "Bag"];

export const ADJUSTMENT_REASONS = [
  "Purchase received",
  "Damaged",
  "Expired",
  "Stock count",
  "Transfer",
  "Returned by customer",
  "Other",
];

export const STOCK_STATUSES: StockStatus[] = ["In stock", "Low stock", "Reorder level", "Out of stock"];

/** Out of stock at 0, low below the reorder level, "Reorder level" exactly at it. */
export function stockStatus(p: Pick<Product, "quantity" | "reorderLevel">): StockStatus {
  if (p.quantity <= 0) return "Out of stock";
  if (p.quantity < p.reorderLevel) return "Low stock";
  if (p.quantity === p.reorderLevel) return "Reorder level";
  return "In stock";
}

export const formatMoney = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatQty = (n: number) => n.toLocaleString("en-US");

/** +40, −6, 0 */
export const formatChange = (n: number) => (n > 0 ? `+${formatQty(n)}` : n < 0 ? `−${formatQty(-n)}` : "0");

/** Compact money for stat cards: LKR 12.4M, LKR 845K */
export function formatCompactLKR(n: number): string {
  if (n >= 1_000_000) return `LKR ${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `LKR ${(n / 1_000).toFixed(0)}K`;
  return `LKR ${formatMoney(n)}`;
}

/** Mark-up on cost, as a percentage: (selling − purchase) ÷ purchase */
export const marginPct = (purchase: number, selling: number) =>
  purchase > 0 ? ((selling - purchase) / purchase) * 100 : 0;

const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "16 Nov 2026, 10:42" in Sri Lanka time, same on server and browser. */
export const formatDateTime = (iso: string) => dateTimeFmt.format(new Date(iso));

/** YYYY-MM-DD of a timestamp, in Sri Lanka time. */
export const localDate = (iso: string) => dayFmt.format(new Date(iso));

export const todayLocal = () => dayFmt.format(new Date());

/** Current time as an ISO string with the +05:30 offset. */
export function nowISO(): string {
  const shifted = new Date(Date.now() + 330 * 60_000);
  return `${shifted.toISOString().slice(0, 19)}+05:30`;
}

/** nextId("PRD", ["PRD-0009", "PRD-0010"], 4) → "PRD-0011" */
export function nextId(prefix: string, ids: string[], pad: number): string {
  const max = ids.reduce((m, id) => Math.max(m, parseInt(id.replace(/\D/g, ""), 10) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(pad, "0")}`;
}

/** "Ransiri Holdings" → "RH", "Nuwan Home Stores" → "NH" */
export function businessPrefix(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter((w) => /^[a-z0-9]/i.test(w))
    .map((w) => w[0].toUpperCase())
    .join("");
  return (letters || "RC").slice(0, 2).padEnd(2, "X");
}

/** Internal Code 128 barcode, e.g. RC-SM-000413 */
export function nextInternalBarcode(prefix: string, existing: string[]): string {
  const max = existing.reduce((m, v) => {
    const match = /^RC-[A-Z]{2}-(\d+)$/.exec(v);
    return match ? Math.max(m, parseInt(match[1], 10)) : m;
  }, 0);
  return `RC-${prefix}-${String(max + 1).padStart(6, "0")}`;
}

/** Download rows as a CSV file (browser only). */
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Id → display name helpers for businesses and shops. */
export function buildLookup(businesses: Business[], shops: Shop[]) {
  const businessNames = new Map(businesses.map((business) => [business.id, business.name]));
  const shopsById = new Map(shops.map((shop) => [shop.id, shop]));
  const businessName = (id: string) => businessNames.get(id) ?? "Unknown business";
  const shopName = (id: string) => shopsById.get(id)?.name ?? "Unknown shop";

  return {
    businessName,
    shopName,
    shopLabel: (id: string) => {
      const shop = shopsById.get(id);
      return shop ? `${businessName(shop.businessId)} / ${shop.name}` : "Unknown shop";
    },
  };
}
