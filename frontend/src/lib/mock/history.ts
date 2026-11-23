/**
 * Generated sample history (1 Oct – 16 Nov 2026) so the Reports section has enough data for
 * monthly totals and period comparisons. It fills in the shop-days the sample records leave out.
 * Deterministic: the same numbers every time.
 * Delete this file once the Django API is connected.
 */
import type { SalesRecord, DailyReport } from "@/types/index";
import { shopCode } from "@/lib/shops";


interface ShopProfile {
  shopId: string;
  businessId: string;
  /** Typical daily sales in LKR */
  daily: number;
  /** Share of sales paid in cash / card (the rest is "other") */
  cash: number;
  card: number;
  /** Typical cash expenses paid from the till per day */
  expenses: number;
  opening: number;
  staff: string;
}

// prettier-ignore
const SHOPS: ShopProfile[] = [
  { shopId: "SHP-KAN-001", businessId: "b1", daily: 215000, cash: 0.5, card: 0.44, expenses: 26000, opening: 25000, staff: "Nimal P." },
  { shopId: "SHP-GAL-002", businessId: "b1", daily: 158000, cash: 0.47, card: 0.5, expenses: 14000, opening: 20000, staff: "Kasun D." },
  { shopId: "SHP-COL-003", businessId: "b2", daily: 186000, cash: 0.44, card: 0.52, expenses: 13500, opening: 20000, staff: "Anushka R." },
  { shopId: "SHP-NUG-004", businessId: "b2", daily: 160000, cash: 0.42, card: 0.54, expenses: 8000, opening: 18000, staff: "Tharindu S." },
  { shopId: "SHP-KUR-005", businessId: "b3", daily: 98000, cash: 0.4, card: 0.57, expenses: 6500, opening: 10000, staff: "Sachini M." },
  { shopId: "SHP-NEG-006", businessId: "b4", daily: 176000, cash: 0.26, card: 0.74, expenses: 5200, opening: 15000, staff: "Dilan S." },
];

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

const round = (n: number, to = 50) => Math.round(n / to) * to;

function days(from: string, to: string): string[] {
  const out: string[] = [];
  const d = new Date(`${from}T00:00:00Z`);
  while (d.toISOString().slice(0, 10) <= to) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** Shop-days 14–16 Nov already in the sample records (mock-sales.ts / mock-reports.ts). */
const SAMPLE_DAYS = new Set([
  "2026-11-14|SHP-GAL-002",
  "2026-11-14|SHP-NEG-006",
  "2026-11-15|SHP-KAN-001",
  "2026-11-15|SHP-COL-003",
  "2026-11-15|SHP-NUG-004",
  "2026-11-16|SHP-KAN-001",
  "2026-11-16|SHP-GAL-002",
  "2026-11-16|SHP-COL-003",
  "2026-11-16|SHP-KUR-005",
  "2026-11-16|SHP-NEG-006",
]);

function build() {
  const rand = random(20261117);
  const sales: SalesRecord[] = [];
  const reports: DailyReport[] = [];
  let salesNo = 10200;
  let reportNo = 1700;

  for (const date of days("2026-10-01", "2026-11-16")) {
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    // Weekends are busier; November runs a little ahead of October.
    const dayFactor = (weekday === 0 || weekday === 6 ? 1.18 : 0.95) * (date >= "2026-11-01" ? 1.04 : 1);

    for (const shop of SHOPS) {
      if (SAMPLE_DAYS.has(`${date}|${shop.shopId}`)) continue;
      const total = round(shop.daily * dayFactor * (0.88 + rand() * 0.24));
      const cash = round(total * (shop.cash + (rand() - 0.5) * 0.04));
      const card = round(total * shop.card);
      const other = Math.max(0, total - cash - card);
      const refund = rand() < 0.35 ? round(rand() * total * 0.01) : 0;
      const txns = Math.max(10, Math.round(total / (shop.shopId === "SHP-NEG-006" ? 7200 : 1050)));
      const id = `SR-${shopCode(shop.shopId)}-${salesNo++}`;

      sales.push({
          id,
          date,
          shop: shop.shopId,
          cash,
          card,
          other,
          refund,
          txns,
          status: "Saved",
          savedAt: `${date}T21:30:00+05:30`,
          review: "Reviewed",
          biz: "",
          by: ""
      });

      const expenses = round(shop.expenses * (0.6 + rand() * 0.8));
      // Most days balance; now and then the till is a little short.
      const difference = rand() < 0.08 ? -round(100 + rand() * 900, 100) : 0;
      reports.push({
        id: `DR-${reportNo++}`,
        date,
        businessId: shop.businessId,
        shopId: shop.shopId,
        preparedBy: shop.staff,
        openingCash: shop.opening,
        salesRecordId: id,
        cashSales: cash,
        cardSales: card,
        otherSales: other,
        expenses,
        closingCash: shop.opening + cash - expenses + difference,
        notes: {
          stock: "",
          staff: "",
          customer: "",
          maintenance: "",
          general: difference ? `LKR ${-difference} short at closing — recounted twice.` : "",
        },
        documentNames: [],
        status: "Reviewed",
        submittedAt: `${date}T21:00:00+05:30`,
        review: { by: "Siva K.", at: `${date}T23:30:00+05:30`, decision: "Reviewed", comment: "" },
        createdAt: `${date}T20:45:00+05:30`,
      });
    }
  }
  return { sales, reports };
}

const history = build();
export const salesHistory = history.sales;
export const reportHistory = history.reports;