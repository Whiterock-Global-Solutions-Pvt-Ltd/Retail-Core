/**
 * Sample bills for the last 7 days (counted back from the day the server starts), so the
 * Sales records list has something to show under "Last 7 days".
 * Each bill uses the shop's own active products. Deterministic: the same bills every time.
 * Sample bills don't move stock (the sample stock levels already allow for them).
 * Delete this file once the Django API is connected.
 */
import type { SaleLine, SalesRecord } from "@/types";
import { mockBusinesses, mockShops, addDays, todayISO } from "@/lib/mock/data";
import { mockStock } from "@/lib/mock/stock";
import { shopCode } from "@/lib/shops";

const STAFF: Record<string, string> = {
  "SHP-KAN-001": "Nimal P.",
  "SHP-GAL-002": "Kasun D.",
  "SHP-COL-003": "Anushka R.",
  "SHP-NUG-004": "Tharindu S.",
  "SHP-KUR-005": "Sachini M.",
  "SHP-NEG-006": "Dilan S.",
};

/** Small seeded random number generator (mulberry32). */
function random(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function sampleBills(today = todayISO()): SalesRecord[] {
  const rand = random(20261124);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  const bills: SalesRecord[] = [];
  let number = 10500;

  for (let back = 6; back >= 0; back--) {
    const date = addDays(today, -back);
    for (const shop of mockShops) {
      const products = mockStock.products.filter((p) => p.shopId === shop.id && p.active);
      if (products.length === 0) continue;
      const biz = mockBusinesses.find((b) => b.id === shop.businessId)?.name ?? "";
      const count = 1 + Math.floor(rand() * 3); // 1–3 bills per shop per day

      for (let i = 0; i < count; i++) {
        // 1–2 different products, 1–4 of each
        const chosen = [...new Set([pick(products), pick(products)])].slice(0, 1 + Math.floor(rand() * 2));
        const lines: SaleLine[] = chosen.map((p) => ({
          productId: p.id,
          name: p.name,
          quantity: 1 + Math.floor(rand() * 4),
          unitPrice: p.sellingPrice,
        }));
        const total = lines.reduce((n, l) => n + l.quantity * l.unitPrice, 0);

        const roll = rand();
        const method = roll < 0.5 ? "Cash" : roll < 0.85 ? "Card" : roll < 0.95 ? "Other" : "Split";
        const cash = method === "Cash" ? total : method === "Split" ? Math.round(total / 2) : 0;
        const card = method === "Card" ? total : method === "Split" ? total - cash : 0;
        const other = method === "Other" ? total : 0;

        const hour = String(9 + Math.floor(rand() * 11)).padStart(2, "0");
        const minute = String(Math.floor(rand() * 60)).padStart(2, "0");
        // Older bills have been checked by a manager; today's and yesterday's are still waiting
        const status = back === 0 && i === count - 1 && rand() < 0.4 ? "Draft" : rand() < 0.03 ? "Void" : "Saved";
        const review = back >= 2 ? (rand() < 0.08 ? "Needs attention" : "Reviewed") : "Not reviewed";

        bills.push({
          id: `SR-${shopCode(shop.id)}-${number++}`,
          date,
          biz,
          shop: shop.name,
          cash,
          card,
          other,
          by: STAFF[shop.id] ?? "Siva K.",
          method,
          lines,
          status,
          savedAt: status === "Draft" ? undefined : `${date}T${hour}:${minute}:00+05:30`,
          review: status === "Saved" ? review : undefined,
          reviewedBy: status === "Saved" && review !== "Not reviewed" ? "Siva K." : undefined,
          voidReason: status === "Void" ? "Entered twice by mistake" : undefined,
        });
      }
    }
  }
  return bills;
}
