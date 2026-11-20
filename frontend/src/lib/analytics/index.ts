/**
 * The Reports section's builders. Each takes the filters and the raw data and returns
 * a table or a statement for the page to draw, export and print.
 * They are plain functions, so the same logic can run on Django data later.
 */
import type { Business, Product, Shop } from "@/types";
import type {
  FilterKey,
  PaymentFilter,
  Report,
  ReportFilters,
  ReportKey,
  ReportRow,
  StatementReport,
  TableReport,
} from "@/types/index";
import { stockStatus, todayLocal } from "@/lib/stock";

type Lookup = {
  shopLabel: (shopId: string) => string;
  businessName: (businessId: string) => string;
};

const addDays = (date: string, days: number) => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatLKR = (amount: number) =>
  new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 }).format(amount);

const buildLookup = (businesses: Business[], shops: Shop[]): Lookup => {
  const businessNames = new Map(businesses.map((business) => [business.id, business.name]));
  const shopLabels = new Map(
    shops.map((shop) => [shop.id, `${businessNames.get(shop.businessId) ?? ""} / ${shop.name}`.trim()]),
  );
  return {
    shopLabel: (shopId) => shopLabels.get(shopId) ?? shopId,
    businessName: (businessId) => businessNames.get(businessId) ?? businessId,
  };
};

type DailyReport = {
  id: string;
  shopId: string;
  date: string;
  status: string;
  expenses: number;
  cashSales: number;
  preparedBy: string;
};

type SalesRecord = {
  id: string;
  shopId: string;
  date: string;
  draft: boolean;
  status: string;
  cash: number;
  card: number;
  other: number;
  refund: number;
  txns: number;
};

export interface ReportData {
  sales: SalesRecord[];
  reports: DailyReport[];
  products: Product[];
  businesses: Business[];
  shops: Shop[];
}

/* ---------------- The six reports ---------------- */

export const REPORTS: { key: ReportKey; letter: string; title: string; blurb: string; filters: FilterKey[] }[] = [
  {
    key: "daily-sales",
    letter: "A",
    title: "Daily sales report",
    blurb: "Cash, card, other, refunds, transactions",
    filters: ["shop", "dates", "pay"],
  },
  {
    key: "daily-expenses",
    letter: "B",
    title: "Daily expense report",
    blurb: "Cash expenses paid out, by shop and day",
    filters: ["shop", "dates"],
  },
  {
    key: "stock",
    letter: "C",
    title: "Stock report",
    blurb: "Quantities, value and stock status",
    filters: ["shop", "category"],
  },
  {
    key: "shop-comparison",
    letter: "D",
    title: "Shop comparison report",
    blurb: "Sales, expenses, profit and growth by shop",
    filters: ["shop", "dates", "pay", "compare"],
  },
  {
    key: "monthly",
    letter: "E",
    title: "Monthly report",
    blurb: "Month totals per business and shop",
    filters: ["shop", "month"],
  },
  {
    key: "profit",
    letter: "F",
    title: "Profit summary",
    blurb: "Revenue, cost of goods, expenses, net result",
    filters: ["shop", "dates"],
  },
];

export const isReportKey = (k: string): k is ReportKey => REPORTS.some((r) => r.key === k);

/* ---------------- Filters ---------------- */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Reads filters from the URL. The default range is this month up to yesterday — the last
 * finished trading day — so comparisons with last month aren't skewed by today's missing sales.
 */
export function parseFilters(
  params: Record<string, string | string[] | undefined>,
  today = todayLocal(),
): ReportFilters {
  const get = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
  const yesterday = addDays(today, -1);
  let from = DATE_RE.test(get("from")) ? get("from") : `${yesterday.slice(0, 7)}-01`;
  let to = DATE_RE.test(get("to")) ? get("to") : yesterday;
  if (to > today) to = today;
  if (from > to) [from, to] = [to, from];
  const pay = get("pay");
  return {
    shopId: get("shop"),
    from,
    to,
    month: /^\d{4}-\d{2}$/.test(get("month")) ? get("month") : today.slice(0, 7),
    category: get("category"),
    pay: (["cash", "card", "other"].includes(pay) ? pay : "") as PaymentFilter,
    // Compare is on unless the form was sent with it unticked.
    compare: get("compare") !== "0",
  };
}

/** The same filters as a query string, for links between reports. */
export function filtersToQuery(f: ReportFilters): string {
  const q = new URLSearchParams();
  if (f.shopId) q.set("shop", f.shopId);
  q.set("from", f.from);
  q.set("to", f.to);
  q.set("month", f.month);
  if (f.category) q.set("category", f.category);
  if (f.pay) q.set("pay", f.pay);
  if (!f.compare) q.set("compare", "0");
  return q.toString();
}

/* ---------------- Shared helpers ---------------- */

const inRange = (date: string, from: string, to: string) => date >= from && date <= to;

/** Sales records that count: drafts and rejected records are left out of reports. */
const counted = (s: SalesRecord) => !s.draft && s.status !== "Rejected";

const salesAmount = (s: SalesRecord, pay: PaymentFilter) => (pay ? s[pay] : s.cash + s.card + s.other);

export const growthPct = (current: number, previous: number) =>
  previous > 0 ? ((current - previous) / previous) * 100 : null;

/** The same dates one month earlier, e.g. 1–16 Nov → 1–16 Oct. */
export function previousPeriod(from: string, to: string): [string, string] {
  const shift = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    const first = new Date(Date.UTC(y, m - 2, 1));
    const lastDay = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
    first.setUTCDate(Math.min(d, lastDay));
    return first.toISOString().slice(0, 10);
  };
  return [shift(from), shift(to)];
}

export function periodLabel(from: string, to: string): string {
  const [a, b] = [formatDate(from), formatDate(to)];
  if (from === to) return a;
  if (from.slice(0, 7) === to.slice(0, 7)) return `${Number(from.slice(8))} – ${b}`;
  return `${a} – ${b}`;
}

export const monthLabel = (yyyyMm: string) =>
  new Date(`${yyyyMm}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

function monthBounds(yyyyMm: string): [string, string] {
  const [y, m] = yyyyMm.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [`${yyyyMm}-01`, `${yyyyMm}-${String(last).padStart(2, "0")}`];
}

/**
 * Cost of goods as a share of selling price, for one shop: the stock-weighted average of
 * purchase ÷ selling across its products. Sales are recorded as daily totals (not per product),
 * so cost of goods sold is estimated as net sales × this ratio.
 */
export function costRatio(shopId: string, products: Product[]): number {
  const ratio = (list: Product[]) => {
    const weight = (p: Product) => Math.max(p.quantity, 1);
    const sell = list.reduce((s, p) => s + p.sellingPrice * weight(p), 0);
    const buy = list.reduce((s, p) => s + p.purchasePrice * weight(p), 0);
    return sell > 0 ? buy / sell : null;
  };
  const own = products.filter((p) => p.shopId === shopId && p.active && p.sellingPrice > 0);
  return ratio(own) ?? ratio(products.filter((p) => p.active && p.sellingPrice > 0)) ?? 0.7;
}

interface ShopTotals {
  sales: number;
  cash: number;
  card: number;
  other: number;
  refunds: number;
  txns: number;
  salesDays: number;
  expenses: number;
  reportDays: number;
  cogs: number;
}

function shopTotals(shopId: string, from: string, to: string, pay: PaymentFilter, data: ReportData): ShopTotals {
  const sales = data.sales.filter((s) => s.shopId === shopId && counted(s) && inRange(s.date, from, to));
  const reports = data.reports.filter((r) => r.shopId === shopId && r.status !== "Draft" && inRange(r.date, from, to));
  const t = {
    sales: sales.reduce((n, s) => n + salesAmount(s, pay), 0),
    cash: sales.reduce((n, s) => n + s.cash, 0),
    card: sales.reduce((n, s) => n + s.card, 0),
    other: sales.reduce((n, s) => n + s.other, 0),
    refunds: sales.reduce((n, s) => n + s.refund, 0),
    txns: sales.reduce((n, s) => n + s.txns, 0),
    salesDays: sales.length,
    expenses: reports.reduce((n, r) => n + r.expenses, 0),
    reportDays: reports.length,
    cogs: 0,
  };
  // Refunds are only split by payment method in total, so they're ignored when one method is chosen.
  const net = pay ? t.sales : t.sales - t.refunds;
  t.cogs = Math.round(net * costRatio(shopId, data.products));
  return t;
}

const shopsInScope = (f: ReportFilters, shops: Shop[]) => (f.shopId ? shops.filter((s) => s.id === f.shopId) : shops);

const payLabel = (pay: PaymentFilter) =>
  pay ? `${pay[0].toUpperCase()}${pay.slice(1)} sales only` : "All payment methods";

const scopeLabel = (f: ReportFilters, lookup: Lookup) => (f.shopId ? lookup.shopLabel(f.shopId) : "All shops");

const compactLKR = (n: number) =>
  Math.abs(n) >= 1_000_000 ? `LKR ${(n / 1_000_000).toFixed(2)}M` : `LKR ${formatLKR(Math.round(n))}`;

/* ---------------- A. Daily sales ---------------- */

function dailySales(f: ReportFilters, data: ReportData, lookup: Lookup): TableReport {
  const rows = data.sales
    .filter((s) => counted(s) && inRange(s.date, f.from, f.to) && (!f.shopId || s.shopId === f.shopId))
    .sort(
      (a, b) => b.date.localeCompare(a.date) || lookup.shopLabel(a.shopId).localeCompare(lookup.shopLabel(b.shopId)),
    );

  const methods = f.pay ? [f.pay] : (["cash", "card", "other"] as const);
  const sum = (key: "cash" | "card" | "other" | "refund" | "txns") => rows.reduce((n, s) => n + s[key], 0);
  const total = rows.reduce((n, s) => n + salesAmount(s, f.pay), 0);

  return {
    kind: "table",
    title: "Daily sales report",
    subtitle: `${periodLabel(f.from, f.to)} · ${scopeLabel(f, lookup)} · ${payLabel(f.pay)}`,
    columns: [
      { key: "date", label: "Date", format: "date" },
      { key: "shop", label: "Business / Shop" },
      ...methods.map((m) => ({ key: m, label: `${m[0].toUpperCase()}${m.slice(1)}`, format: "lkr" as const })),
      ...(f.pay ? [] : [{ key: "total", label: "Total", format: "lkr" as const }]),
      { key: "refund", label: "Refunds", format: "lkr" },
      ...(f.pay ? [] : [{ key: "net", label: "Net sales", format: "lkr" as const }]),
      { key: "txns", label: "Transactions", format: "qty" },
      { key: "record", label: "Record" },
    ],
    rows: rows.map((s) => ({
      date: s.date,
      shop: lookup.shopLabel(s.shopId),
      cash: s.cash,
      card: s.card,
      other: s.other,
      total: s.cash + s.card + s.other,
      refund: s.refund,
      net: s.cash + s.card + s.other - s.refund,
      txns: s.txns,
      record: s.id,
      _href: `/sales/${s.id}`,
    })),
    totals: {
      date: null,
      shop: `${rows.length} day${rows.length === 1 ? "" : "s"} of sales`,
      cash: sum("cash"),
      card: sum("card"),
      other: sum("other"),
      total,
      refund: sum("refund"),
      net: total - sum("refund"),
      txns: sum("txns"),
      record: null,
    },
    summary: rows.length
      ? `Total ${compactLKR(total)} · average ${compactLKR(total / rows.length)} per shop-day`
      : undefined,
    notes: ["Draft and rejected sales records are left out."],
    empty: "No sales records in this period.",
  };
}

/* ---------------- B. Daily expenses ---------------- */

function dailyExpenses(f: ReportFilters, data: ReportData, lookup: Lookup): TableReport {
  const rows = data.reports
    .filter((r) => r.status !== "Draft" && inRange(r.date, f.from, f.to) && (!f.shopId || r.shopId === f.shopId))
    .sort(
      (a, b) => b.date.localeCompare(a.date) || lookup.shopLabel(a.shopId).localeCompare(lookup.shopLabel(b.shopId)),
    );
  const total = rows.reduce((n, r) => n + r.expenses, 0);
  const cashSales = rows.reduce((n, r) => n + r.cashSales, 0);

  return {
    kind: "table",
    title: "Daily expense report",
    subtitle: `${periodLabel(f.from, f.to)} · ${scopeLabel(f, lookup)}`,
    columns: [
      { key: "date", label: "Date", format: "date" },
      { key: "shop", label: "Business / Shop" },
      { key: "expenses", label: "Cash expenses", format: "lkr" },
      { key: "cashSales", label: "Cash sales", format: "lkr" },
      { key: "share", label: "% of cash sales", format: "pct" },
      { key: "by", label: "Prepared by" },
      { key: "report", label: "Daily report" },
    ],
    rows: rows.map((r) => ({
      date: r.date,
      shop: lookup.shopLabel(r.shopId),
      expenses: r.expenses,
      cashSales: r.cashSales,
      share: r.cashSales ? (r.expenses / r.cashSales) * 100 : null,
      by: r.preparedBy,
      report: r.id,
      _href: `/daily-reports/${r.id}`,
    })),
    totals: {
      date: null,
      shop: `${rows.length} report${rows.length === 1 ? "" : "s"}`,
      expenses: total,
      cashSales,
      share: cashSales ? (total / cashSales) * 100 : null,
      by: null,
      report: null,
    },
    summary: rows.length
      ? `Total expenses ${compactLKR(total)} · average ${compactLKR(total / rows.length)} per report`
      : undefined,
    notes: [
      "Cash paid out of the till, from submitted daily reports.",
      "Expense categories and other payment methods will appear here once the Expenses module is built.",
    ],
    empty: "No submitted daily reports in this period.",
  };
}

/* ---------------- C. Stock ---------------- */

function stockReport(f: ReportFilters, data: ReportData, lookup: Lookup): TableReport {
  const rows = data.products
    .filter((p) => p.active && (!f.shopId || p.shopId === f.shopId) && (!f.category || p.category === f.category))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  const sum = (fn: (p: Product) => number) => rows.reduce((n, p) => n + fn(p), 0);

  return {
    kind: "table",
    title: "Stock report",
    subtitle: `Stock on hand now · ${scopeLabel(f, lookup)} · ${f.category || "All categories"}`,
    columns: [
      { key: "product", label: "Product" },
      { key: "category", label: "Category" },
      { key: "shop", label: "Business / Shop" },
      { key: "qty", label: "Available", format: "qty" },
      { key: "reorder", label: "Reorder at", format: "qty" },
      { key: "status", label: "Status", format: "stockStatus" },
      { key: "cost", label: "Cost value", format: "lkr" },
      { key: "retail", label: "Retail value", format: "lkr" },
    ],
    rows: rows.map((p) => ({
      product: p.name,
      category: p.category,
      shop: lookup.shopLabel(p.shopId),
      qty: p.quantity,
      reorder: p.reorderLevel,
      status: stockStatus(p),
      cost: p.quantity * p.purchasePrice,
      retail: p.quantity * p.sellingPrice,
      _href: `/stock/products/${p.id}`,
    })),
    totals: {
      product: `${rows.length} product${rows.length === 1 ? "" : "s"}`,
      category: null,
      shop: null,
      qty: sum((p) => p.quantity),
      reorder: null,
      status: `${rows.filter((p) => stockStatus(p) !== "In stock").length} need attention`,
      cost: sum((p) => p.quantity * p.purchasePrice),
      retail: sum((p) => p.quantity * p.sellingPrice),
    },
    notes: ["Shows stock on hand right now — dates don't apply. Inactive products are left out."],
    empty: "No active products match these filters.",
  };
}

/* ---------------- D. Shop comparison ---------------- */

function shopComparison(f: ReportFilters, data: ReportData, lookup: Lookup): TableReport {
  const [pFrom, pTo] = previousPeriod(f.from, f.to);
  const rows = shopsInScope(f, data.shops)
    .map((shop) => {
      const now = shopTotals(shop.id, f.from, f.to, f.pay, data);
      const before = f.compare ? shopTotals(shop.id, pFrom, pTo, f.pay, data) : null;
      const net = f.pay ? now.sales : now.sales - now.refunds;
      return { shop, now, before, profit: net - now.cogs - now.expenses };
    })
    .sort((a, b) => b.now.sales - a.now.sales);

  const totalSales = rows.reduce((n, r) => n + r.now.sales, 0);
  const totalExpenses = rows.reduce((n, r) => n + r.now.expenses, 0);
  const totalProfit = rows.reduce((n, r) => n + r.profit, 0);
  const totalBefore = rows.reduce((n, r) => n + (r.before?.sales ?? 0), 0);

  return {
    kind: "table",
    title: "Shop comparison report",
    subtitle: `${periodLabel(f.from, f.to)}${f.compare ? ` compared with ${periodLabel(pFrom, pTo)}` : ""} · ${payLabel(f.pay)}`,
    columns: [
      { key: "shop", label: "Business / Shop" },
      { key: "sales", label: "Total sales", format: "lkr" },
      { key: "expenses", label: "Total expenses", format: "lkr" },
      { key: "cogs", label: "Cost of goods sold", format: "lkr" },
      { key: "profit", label: "Estimated profit", format: "signedLkr" },
      ...(f.compare ? [{ key: "growth", label: "Sales growth", format: "growth" as const }] : []),
    ],
    rows: rows.map((r) => ({
      shop: lookup.shopLabel(r.shop.id),
      sales: r.now.sales,
      expenses: r.now.expenses,
      cogs: r.now.cogs,
      profit: r.profit,
      growth: r.before ? growthPct(r.now.sales, r.before.sales) : null,
    })),
    totals: {
      shop: "All shops",
      sales: totalSales,
      expenses: totalExpenses,
      cogs: rows.reduce((n, r) => n + r.now.cogs, 0),
      profit: totalProfit,
      growth: f.compare ? growthPct(totalSales, totalBefore) : null,
    },
    summary: `Totals: sales ${compactLKR(totalSales)} · expenses ${compactLKR(totalExpenses)} · estimated profit ${compactLKR(totalProfit)}`,
    notes: [
      "Cost of goods sold is estimated: net sales × each shop's average product cost (from Stock), because sales are recorded as daily totals, not per product.",
      "Expenses are cash expenses from submitted daily reports. Profit = sales − refunds − cost of goods − expenses.",
    ],
    empty: "No shops match these filters.",
  };
}

/* ---------------- E. Monthly ---------------- */

function monthlyReport(f: ReportFilters, data: ReportData, lookup: Lookup): TableReport {
  const [from, monthEnd] = monthBounds(f.month);
  const prevMonth = previousPeriod(from, from)[0].slice(0, 7);
  // A month still in progress is compared with the same days of last month, not the whole month.
  const lastDay = addDays(todayLocal(), -1);
  const partMonth = monthEnd > lastDay && from <= lastDay;
  const to = partMonth ? lastDay : monthEnd;
  const [pFrom, pTo] = partMonth ? previousPeriod(from, to) : monthBounds(prevMonth);
  const rows = shopsInScope(f, data.shops).map((shop) => ({
    shop,
    now: shopTotals(shop.id, from, to, "", data),
    before: shopTotals(shop.id, pFrom, pTo, "", data),
  }));
  const sum = (fn: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + fn(r), 0);
  const total = sum((r) => r.now.sales);

  return {
    kind: "table",
    title: "Monthly report",
    subtitle: partMonth
      ? `${monthLabel(f.month)} so far (${periodLabel(from, to)}) · ${scopeLabel(f, lookup)} · compared with ${periodLabel(pFrom, pTo)}`
      : `${monthLabel(f.month)} · ${scopeLabel(f, lookup)} · compared with ${monthLabel(prevMonth)}`,
    columns: [
      { key: "shop", label: "Business / Shop" },
      { key: "days", label: "Days", format: "qty" },
      { key: "cash", label: "Cash", format: "lkr" },
      { key: "card", label: "Card", format: "lkr" },
      { key: "other", label: "Other", format: "lkr" },
      { key: "sales", label: "Total sales", format: "lkr" },
      { key: "refunds", label: "Refunds", format: "lkr" },
      { key: "txns", label: "Bills", format: "qty" },
      { key: "avg", label: "Avg bill", format: "lkr" },
      { key: "expenses", label: "Expenses", format: "lkr" },
      { key: "growth", label: "vs last month", format: "growth" },
    ],
    rows: rows
      .sort(
        (a, b) =>
          lookup.businessName(a.shop.businessId).localeCompare(lookup.businessName(b.shop.businessId)) ||
          b.now.sales - a.now.sales,
      )
      .map((r) => ({
        shop: lookup.shopLabel(r.shop.id),
        days: r.now.salesDays,
        cash: r.now.cash,
        card: r.now.card,
        other: r.now.other,
        sales: r.now.sales,
        refunds: r.now.refunds,
        txns: r.now.txns,
        avg: r.now.txns ? Math.round(r.now.sales / r.now.txns) : null,
        expenses: r.now.expenses,
        growth: growthPct(r.now.sales, r.before.sales),
      })),
    totals: {
      shop: "All shops",
      days: sum((r) => r.now.salesDays),
      cash: sum((r) => r.now.cash),
      card: sum((r) => r.now.card),
      other: sum((r) => r.now.other),
      sales: total,
      refunds: sum((r) => r.now.refunds),
      txns: sum((r) => r.now.txns),
      avg: sum((r) => r.now.txns) ? Math.round(total / sum((r) => r.now.txns)) : null,
      expenses: sum((r) => r.now.expenses),
      growth: growthPct(
        total,
        sum((r) => r.before.sales),
      ),
    },
    summary: `${monthLabel(f.month)}: sales ${compactLKR(total)} across ${sum((r) => r.now.salesDays)} shop-days`,
    notes: [
      partMonth
        ? "This month isn't over yet, so growth compares the same days of each month."
        : "Growth compares whole months.",
    ],
    empty: "No shops match these filters.",
  };
}

/* ---------------- F. Profit summary ---------------- */

function profitSummary(f: ReportFilters, data: ReportData, lookup: Lookup): StatementReport {
  const totals = shopsInScope(f, data.shops).map((s) => shopTotals(s.id, f.from, f.to, "", data));
  const sum = (k: keyof ShopTotals) => totals.reduce((n, t) => n + t[k], 0);
  const revenue = sum("sales");
  const refunds = sum("refunds");
  const cogs = sum("cogs");
  const gross = revenue - refunds - cogs;
  const expenses = sum("expenses");

  return {
    kind: "statement",
    title: `Profit summary — ${f.shopId ? lookup.shopLabel(f.shopId) : "all businesses"}`,
    subtitle: periodLabel(f.from, f.to),
    lines: [
      { label: "Sales revenue", value: revenue },
      { label: "Refunds", value: refunds, kind: "minus" },
      { label: "Cost of goods sold (estimated)", value: cogs, kind: "minus" },
      { label: "Estimated gross profit", value: gross, kind: "total" },
      { label: "Operating expenses", value: expenses, kind: "minus" },
      { label: "Estimated net operating result", value: gross - expenses, kind: "total" },
    ],
    notes: [
      revenue
        ? `Gross margin ${((gross / revenue) * 100).toFixed(1)}% · net margin ${(((gross - expenses) / revenue) * 100).toFixed(1)}% of sales.`
        : "No sales in this period.",
      "Cost of goods sold is estimated from each shop's average product cost in Stock.",
      "Operating expenses are cash expenses from daily reports; wages and other costs will be added with the Expenses and Staff modules.",
    ],
  };
}

/* ---------------- Entry point ---------------- */

export function buildReport(key: ReportKey, filters: ReportFilters, data: ReportData): Report {
  const lookup = buildLookup(data.businesses, data.shops);
  switch (key) {
    case "daily-sales":
      return dailySales(filters, data, lookup);
    case "daily-expenses":
      return dailyExpenses(filters, data, lookup);
    case "stock":
      return stockReport(filters, data, lookup);
    case "shop-comparison":
      return shopComparison(filters, data, lookup);
    case "monthly":
      return monthlyReport(filters, data, lookup);
    case "profit":
      return profitSummary(filters, data, lookup);
  }
}

/** Plain rows for CSV export, using the same columns as the screen. */
export function reportToCsvRows(report: Report): (string | number)[][] {
  if (report.kind === "statement") {
    return [
      [report.title],
      [report.subtitle],
      [],
      ["Line", "LKR"],
      ...report.lines.map((l) => [l.label, l.kind === "minus" ? -l.value : l.value]),
    ];
  }
  const head = report.columns.map((c) => c.label);
  const line = (r: ReportRow) =>
    report.columns.map((c) => {
      const v = r[c.key];
      if (v === null || v === undefined) return "";
      return typeof v === "number" && (c.format === "pct" || c.format === "growth") ? Number(v.toFixed(1)) : v;
    });
  return [
    [report.title],
    [report.subtitle],
    [],
    head,
    ...report.rows.map(line),
    ...(report.totals ? [line(report.totals)] : []),
  ];
}