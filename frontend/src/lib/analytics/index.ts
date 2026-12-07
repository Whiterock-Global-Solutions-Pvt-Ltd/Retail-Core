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
import type { AttendanceRecord, Employee } from "@/types/attendance";
import type { ExpenseRecord } from "@/types/expenses";
import type { SupplierPurchase } from "@/types/suppliers";
import type { MaintenanceRequest, PropertyLicence } from "@/types/property";
import type { Permission } from "@/lib/access";
import { stockStatus, todayLocal } from "@/lib/stock";
import { DEFAULT_CURRENCY, currencyOf } from "@/lib/currency";
import { NO_WORK_STATUSES, normalMinutes, overtimeMinutes, overtimeRate, workedMinutes } from "@/lib/attendance";
import { EXPIRY_WARNING_DAYS, daysUntil, licenceStatus } from "@/lib/property";

type Lookup = {
  shopLabel: (shopId: string) => string;
  businessName: (businessId: string) => string;
  /** Money in the report's currency, e.g. "£185,000" or "£1.24M" */
  money: (n: number) => string;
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

/** Short money for summaries: "£185,000", "£1.24M". */
export function compactMoney(n: number, currency: string): string {
  const big = Math.abs(n) >= 1_000_000;
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    notation: big ? "compact" : "standard",
    maximumFractionDigits: big ? 2 : 0,
  }).format(n);
}

const buildLookup = (businesses: Business[], shops: Shop[], currency: string): Lookup => {
  const businessNames = new Map(businesses.map((business) => [business.id, business.name]));
  const shopLabels = new Map(shops.map((shop) => [shop.id, shop.name]));
  return {
    shopLabel: (shopId) => shopLabels.get(shopId) ?? shopId,
    businessName: (businessId) => businessNames.get(businessId) ?? businessId,
    money: (n) => compactMoney(n, currency),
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
};

export type ReportExpense = Pick<ExpenseRecord, "id" | "shopId" | "date" | "category" | "amount" | "paymentMethod">;
/** A purchase order with its shop id (older orders only store the shop's name). */
export type ReportPurchase = Pick<SupplierPurchase, "id" | "supplierId" | "date" | "dueDate" | "total" | "paid"> & {
  shopId: string;
};

export interface ReportData {
  sales: SalesRecord[];
  reports: DailyReport[];
  products: Product[];
  businesses: Business[];
  shops: Shop[];
  /** Expenses module (rent, bills, repairs…) */
  expenses?: ReportExpense[];
  purchases?: ReportPurchase[];
  suppliers?: { id: string; name: string; category: string }[];
  attendance?: AttendanceRecord[];
  employees?: Employee[];
  maintenance?: MaintenanceRequest[];
  licences?: PropertyLicence[];
  /** yyyy-mm-dd; defaults to today */
  today?: string;
}

/* ---------------- The reports ---------------- */

export interface ReportMeta {
  key: ReportKey;
  letter: string;
  title: string;
  blurb: string;
  filters: FilterKey[];
  /** Extra permission needed on top of Reports › View (the data belongs to another module) */
  permission?: Permission;
}

export const REPORTS: ReportMeta[] = [
  {
    key: "daily-sales",
    letter: "A",
    title: "Daily sales report",
    blurb: "Cash, card and other sales by day",
    filters: ["shop", "dates", "pay"],
  },
  {
    key: "daily-expenses",
    letter: "B",
    title: "Daily expense report",
    blurb: "Cash paid out of the till, by shop and day",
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
    blurb: "Sales, expenses, wages, profit and growth by shop",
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
    blurb: "Revenue, cost of goods, expenses, wages, net result",
    filters: ["shop", "dates"],
  },
  {
    key: "expenses",
    letter: "G",
    title: "Expense report",
    blurb: "All expenses by category and payment method",
    filters: ["shop", "dates", "expenseCategory"],
    permission: "expenses.list.view",
  },
  {
    key: "suppliers",
    letter: "H",
    title: "Supplier purchases & balances",
    blurb: "Purchase orders, payments and what is still owed",
    filters: ["shop", "dates"],
    permission: "suppliers.purchases.view",
  },
  {
    key: "staff-costs",
    letter: "I",
    title: "Staff cost report",
    blurb: "Approved hours, overtime and wage cost per employee",
    filters: ["shop", "dates"],
    permission: "attendance.wages.view",
  },
  {
    key: "maintenance",
    letter: "J",
    title: "Maintenance report",
    blurb: "Repair requests, status and cost",
    filters: ["shop", "dates"],
    permission: "property.maintenance.view",
  },
  {
    key: "licences",
    letter: "K",
    title: "Licence expiry report",
    blurb: "Every licence and when it expires",
    filters: ["shop"],
    permission: "property.licences.view",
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
    expenseCategory: get("expenseCategory"),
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
  if (f.expenseCategory) q.set("expenseCategory", f.expenseCategory);
  if (f.pay) q.set("pay", f.pay);
  if (!f.compare) q.set("compare", "0");
  return q.toString();
}

/* ---------------- Shared helpers ---------------- */

const inRange = (date: string, from: string, to: string) => date >= from && date <= to;

/** Sales rows are the shops' daily reports (one per shop per day); drafts don't count. */
const counted = (s: SalesRecord) => !s.draft && s.status === "Saved";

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

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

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

/** Pay for one attendance record: only approved, worked days count (as on the wage report). */
function recordPay(r: AttendanceRecord, e: Employee) {
  const paid = r.approval === "Approved" && !NO_WORK_STATUSES.includes(r.status);
  const worked = paid ? workedMinutes(r) : 0;
  const normal = normalMinutes(worked);
  const overtime = overtimeMinutes(worked);
  return {
    paid,
    normal,
    overtime,
    basic: (normal / 60) * e.hourlyRate,
    overtimePay: (overtime / 60) * overtimeRate(e),
  };
}

/** Wage cost (basic + overtime) of approved hours worked at a shop in the period. */
function wageCost(shopId: string, from: string, to: string, data: ReportData): number {
  const employees = new Map((data.employees ?? []).map((e) => [e.id, e]));
  return (data.attendance ?? [])
    .filter((r) => r.shopId === shopId && inRange(r.date, from, to))
    .reduce((n, r) => {
      const e = employees.get(r.employeeId);
      if (!e) return n;
      const p = recordPay(r, e);
      return n + p.basic + p.overtimePay;
    }, 0);
}

interface ShopTotals {
  sales: number;
  cash: number;
  card: number;
  other: number;
  salesDays: number;
  /** Cash paid out of the till (daily reports) */
  tillExpenses: number;
  /** Expenses module: rent, bills, repairs… */
  billExpenses: number;
  /** Approved hours × pay rate */
  wages: number;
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
    salesDays: sales.length,
    tillExpenses: reports.reduce((n, r) => n + r.expenses, 0),
    billExpenses: (data.expenses ?? [])
      .filter((e) => e.shopId === shopId && inRange(e.date, from, to))
      .reduce((n, e) => n + e.amount, 0),
    wages: wageCost(shopId, from, to, data),
    reportDays: reports.length,
    cogs: 0,
  };
  t.cogs = Math.round(t.sales * costRatio(shopId, data.products));
  return t;
}

/** Till paid-outs + Expenses module. */
const expensesOf = (t: ShopTotals) => t.tillExpenses + t.billExpenses;

const shopsInScope = (f: ReportFilters, shops: Shop[]) => (f.shopId ? shops.filter((s) => s.id === f.shopId) : shops);

const payLabel = (pay: PaymentFilter) =>
  pay ? `${pay[0].toUpperCase()}${pay.slice(1)} sales only` : "All payment methods";

const scopeLabel = (f: ReportFilters, lookup: Lookup) => (f.shopId ? lookup.shopLabel(f.shopId) : "All shops");

const inShop = (f: ReportFilters, row: { shopId: string }) => !f.shopId || row.shopId === f.shopId;

/**
 * The currency the report is shown in: the shops' own currency. If the shops in the report use
 * different currencies, amounts can't be added up properly, so the report says so.
 */
export function reportCurrency(f: Pick<ReportFilters, "shopId">, shops: Shop[]): { currency: string; mixed: string[] } {
  const codes = [...new Set(shopsInScope(f as ReportFilters, shops).map((s) => currencyOf(s)))];
  return { currency: codes.length === 1 ? codes[0] : DEFAULT_CURRENCY, mixed: codes.length > 1 ? codes : [] };
}

/* ---------------- A. Daily sales ---------------- */

function dailySales(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const rows = data.sales
    .filter((s) => counted(s) && inRange(s.date, f.from, f.to) && inShop(f, s))
    .sort(
      (a, b) => b.date.localeCompare(a.date) || lookup.shopLabel(a.shopId).localeCompare(lookup.shopLabel(b.shopId)),
    );

  const methods = f.pay ? [f.pay] : (["cash", "card", "other"] as const);
  const sum = (key: "cash" | "card" | "other") => rows.reduce((n, s) => n + s[key], 0);
  const total = rows.reduce((n, s) => n + salesAmount(s, f.pay), 0);

  return {
    kind: "table",
    title: "Daily sales report",
    subtitle: `${periodLabel(f.from, f.to)} · ${scopeLabel(f, lookup)} · ${payLabel(f.pay)}`,
    columns: [
      { key: "date", label: "Date", format: "date" },
      { key: "shop", label: "Business / Shop" },
      ...methods.map((m) => ({ key: m, label: `${m[0].toUpperCase()}${m.slice(1)}`, format: "money" as const })),
      ...(f.pay ? [] : [{ key: "total", label: "Total", format: "money" as const }]),
      { key: "record", label: "Record" },
    ],
    rows: rows.map((s) => ({
      date: s.date,
      shop: lookup.shopLabel(s.shopId),
      cash: s.cash,
      card: s.card,
      other: s.other,
      total: s.cash + s.card + s.other,
      record: s.id,
      _href: `/sales/${s.id}`,
    })),
    totals: {
      date: null,
      shop: `${plural(rows.length, "day")} of sales`,
      cash: sum("cash"),
      card: sum("card"),
      other: sum("other"),
      total,
      record: null,
    },
    summary: rows.length
      ? `Total ${lookup.money(total)} · average ${lookup.money(total / rows.length)} per shop-day`
      : undefined,
    notes: ["Sales come from the shops' daily reports. Draft reports are left out until they're submitted."],
    empty: "No daily reports with sales in this period.",
  };
}

/* ---------------- B. Daily expenses (till) ---------------- */

function dailyExpenses(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const rows = data.reports
    .filter((r) => r.status !== "Draft" && inRange(r.date, f.from, f.to) && inShop(f, r))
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
      { key: "expenses", label: "Cash expenses", format: "money" },
      { key: "cashSales", label: "Cash sales", format: "money" },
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
      _href: `/sales/daily-reports/${r.id}`,
    })),
    totals: {
      date: null,
      shop: plural(rows.length, "report"),
      expenses: total,
      cashSales,
      share: cashSales ? (total / cashSales) * 100 : null,
      by: null,
      report: null,
    },
    summary: rows.length
      ? `Total paid out ${lookup.money(total)} · average ${lookup.money(total / rows.length)} per report`
      : undefined,
    notes: [
      "Cash paid out of the till, from submitted daily reports.",
      "Rent, bills, repairs and other expenses are in G. Expense report.",
    ],
    empty: "No submitted daily reports in this period.",
  };
}

/* ---------------- C. Stock ---------------- */

function stockReport(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const rows = data.products
    .filter((p) => p.active && inShop(f, p) && (!f.category || p.category === f.category))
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
      { key: "cost", label: "Cost value", format: "money" },
      { key: "retail", label: "Retail value", format: "money" },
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
      product: plural(rows.length, "product"),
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

function shopComparison(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const [pFrom, pTo] = previousPeriod(f.from, f.to);
  const rows = shopsInScope(f, data.shops)
    .map((shop) => {
      const now = shopTotals(shop.id, f.from, f.to, f.pay, data);
      const before = f.compare ? shopTotals(shop.id, pFrom, pTo, f.pay, data) : null;
      return { shop, now, before, profit: now.sales - now.cogs - expensesOf(now) - now.wages };
    })
    .sort((a, b) => b.now.sales - a.now.sales);

  const sum = (fn: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + fn(r), 0);
  const totalSales = sum((r) => r.now.sales);
  const totalExpenses = sum((r) => expensesOf(r.now));
  const totalWages = sum((r) => r.now.wages);
  const totalProfit = sum((r) => r.profit);

  return {
    kind: "table",
    title: "Shop comparison report",
    subtitle: `${periodLabel(f.from, f.to)}${f.compare ? ` compared with ${periodLabel(pFrom, pTo)}` : ""} · ${payLabel(f.pay)}`,
    columns: [
      { key: "shop", label: "Business / Shop" },
      { key: "sales", label: "Total sales", format: "money" },
      { key: "cogs", label: "Cost of goods sold", format: "money" },
      { key: "expenses", label: "Expenses", format: "money" },
      { key: "wages", label: "Staff wages", format: "money" },
      { key: "profit", label: "Estimated profit", format: "signedMoney" },
      ...(f.compare ? [{ key: "growth", label: "Sales growth", format: "growth" as const }] : []),
    ],
    rows: rows.map((r) => ({
      shop: lookup.shopLabel(r.shop.id),
      sales: r.now.sales,
      cogs: r.now.cogs,
      expenses: expensesOf(r.now),
      wages: r.now.wages,
      profit: r.profit,
      growth: r.before ? growthPct(r.now.sales, r.before.sales) : null,
    })),
    totals: {
      shop: "All shops",
      sales: totalSales,
      cogs: sum((r) => r.now.cogs),
      expenses: totalExpenses,
      wages: totalWages,
      profit: totalProfit,
      growth: f.compare ? growthPct(totalSales, sum((r) => r.before?.sales ?? 0)) : null,
    },
    summary: `Totals: sales ${lookup.money(totalSales)} · expenses ${lookup.money(totalExpenses)} · wages ${lookup.money(totalWages)} · estimated profit ${lookup.money(totalProfit)}`,
    notes: [
      "Cost of goods sold is estimated: sales × each shop's average product cost (from Stock), because sales are recorded as daily totals, not per product.",
      "Expenses = cash paid out of the till (daily reports) + expenses recorded in Expenses. Staff wages = approved attendance hours × pay rate, overtime included.",
      "Profit = sales − cost of goods − expenses − staff wages.",
    ],
    empty: "No shops match these filters.",
  };
}

/* ---------------- E. Monthly ---------------- */

function monthlyReport(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const [from, monthEnd] = monthBounds(f.month);
  const prevMonth = previousPeriod(from, from)[0].slice(0, 7);
  // A month still in progress is compared with the same days of last month, not the whole month.
  const lastDay = addDays(data.today ?? todayLocal(), -1);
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
      { key: "cash", label: "Cash", format: "money" },
      { key: "card", label: "Card", format: "money" },
      { key: "other", label: "Other", format: "money" },
      { key: "sales", label: "Total sales", format: "money" },
      { key: "expenses", label: "Expenses", format: "money" },
      { key: "wages", label: "Staff wages", format: "money" },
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
        expenses: expensesOf(r.now),
        wages: r.now.wages,
        growth: growthPct(r.now.sales, r.before.sales),
      })),
    totals: {
      shop: "All shops",
      days: sum((r) => r.now.salesDays),
      cash: sum((r) => r.now.cash),
      card: sum((r) => r.now.card),
      other: sum((r) => r.now.other),
      sales: total,
      expenses: sum((r) => expensesOf(r.now)),
      wages: sum((r) => r.now.wages),
      growth: growthPct(
        total,
        sum((r) => r.before.sales),
      ),
    },
    summary: `${monthLabel(f.month)}: sales ${lookup.money(total)} across ${sum((r) => r.now.salesDays)} shop-days`,
    notes: [
      partMonth
        ? "This month isn't over yet, so growth compares the same days of each month."
        : "Growth compares whole months.",
      "Expenses = till paid-outs + Expenses module. Staff wages = approved attendance hours.",
    ],
    empty: "No shops match these filters.",
  };
}

/* ---------------- F. Profit summary ---------------- */

function profitSummary(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<StatementReport, "currency"> {
  const totals = shopsInScope(f, data.shops).map((s) => shopTotals(s.id, f.from, f.to, "", data));
  const sum = (k: keyof ShopTotals) => totals.reduce((n, t) => n + t[k], 0);
  const revenue = sum("sales");
  const cogs = sum("cogs");
  const gross = revenue - cogs;
  const till = sum("tillExpenses");
  const bills = sum("billExpenses");
  const wages = sum("wages");
  const net = gross - till - bills - wages;

  return {
    kind: "statement",
    title: `Profit summary — ${f.shopId ? lookup.shopLabel(f.shopId) : "all businesses"}`,
    subtitle: periodLabel(f.from, f.to),
    lines: [
      { label: "Sales revenue", value: revenue },
      { label: "Cost of goods sold (estimated)", value: cogs, kind: "minus" },
      { label: "Estimated gross profit", value: gross, kind: "total" },
      { label: "Cash paid out of the till (daily reports)", value: till, kind: "minus" },
      { label: "Rent, bills and other expenses (Expenses)", value: bills, kind: "minus" },
      { label: "Staff wages (approved hours)", value: wages, kind: "minus" },
      { label: "Estimated net operating result", value: net, kind: "total" },
    ],
    notes: [
      revenue
        ? `Gross margin ${((gross / revenue) * 100).toFixed(1)}% · net margin ${((net / revenue) * 100).toFixed(1)}% of sales.`
        : "No sales in this period.",
      "Cost of goods sold is estimated from each shop's average product cost in Stock.",
      "Staff wages are approved attendance hours × pay rate, overtime included. Hours still waiting for approval aren't counted yet. Don't also record the same pay under Expenses, or it is counted twice.",
    ],
  };
}

/* ---------------- G. Expenses (Expenses module + till) ---------------- */

const EXPENSE_METHODS = [
  { key: "cash", method: "Cash", label: "Cash" },
  { key: "card", method: "Card", label: "Card" },
  { key: "bank", method: "Bank transfer", label: "Bank transfer" },
  { key: "other", method: "Other", label: "Other" },
] as const;

/** The till paid-outs row in the Expense report. */
export const TILL_EXPENSES = "Till paid-outs (daily reports)";

function expenseReport(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const list = (data.expenses ?? []).filter(
    (e) => inRange(e.date, f.from, f.to) && inShop(f, e) && (!f.expenseCategory || e.category === f.expenseCategory),
  );
  const groups = new Map<string, ReportExpense[]>();
  for (const e of list) groups.set(e.category, [...(groups.get(e.category) ?? []), e]);

  const rows: ReportRow[] = [...groups].map(([category, items]) => {
    const byMethod = (m: string) => items.filter((e) => e.paymentMethod === m).reduce((n, e) => n + e.amount, 0);
    return {
      category,
      records: items.length,
      ...Object.fromEntries(EXPENSE_METHODS.map((m) => [m.key, byMethod(m.method)])),
      total: items.reduce((n, e) => n + e.amount, 0),
      share: null,
      _href: "/expenses",
    };
  });

  // Cash paid out of the till is an expense too; it's on the daily reports, not in Expenses.
  const showTill = !f.expenseCategory || f.expenseCategory === TILL_EXPENSES;
  if (showTill) {
    const till = data.reports.filter(
      (r) => r.status !== "Draft" && r.expenses > 0 && inRange(r.date, f.from, f.to) && inShop(f, r),
    );
    const amount = till.reduce((n, r) => n + r.expenses, 0);
    if (till.length)
      rows.push({ category: TILL_EXPENSES, records: till.length, cash: amount, card: 0, bank: 0, other: 0, total: amount, share: null });
  }

  const total = rows.reduce((n, r) => n + (r.total as number), 0);
  for (const r of rows) r.share = total ? ((r.total as number) / total) * 100 : null;
  rows.sort((a, b) => (b.total as number) - (a.total as number));
  const sumKey = (k: string) => rows.reduce((n, r) => n + ((r[k] as number) || 0), 0);
  const top = rows[0];

  return {
    kind: "table",
    title: "Expense report",
    subtitle: `${periodLabel(f.from, f.to)} · ${scopeLabel(f, lookup)} · ${f.expenseCategory || "All categories"}`,
    columns: [
      { key: "category", label: "Category" },
      { key: "records", label: "Records", format: "qty" },
      ...EXPENSE_METHODS.map((m) => ({ key: m.key, label: m.label, format: "money" as const })),
      { key: "total", label: "Total", format: "money" },
      { key: "share", label: "% of total", format: "pct" },
    ],
    rows,
    totals: {
      category: plural(rows.length, "category", "categories"),
      records: sumKey("records"),
      ...Object.fromEntries(EXPENSE_METHODS.map((m) => [m.key, sumKey(m.key)])),
      total,
      share: total ? 100 : null,
    },
    summary: top
      ? `Total spent ${lookup.money(total)} · largest: ${top.category} (${lookup.money(top.total as number)}, ${(top.share as number).toFixed(0)}%)`
      : undefined,
    notes: [
      "Expenses recorded in Expenses, plus cash paid out of the till on submitted daily reports.",
      "Staff wages from attendance are in I. Staff cost report.",
    ],
    empty: "No expenses in this period.",
  };
}

/* ---------------- H. Supplier purchases & balances ---------------- */

function supplierReport(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const today = data.today ?? todayLocal();
  const orders = (data.purchases ?? []).filter((p) => inRange(p.date, f.from, f.to) && inShop(f, p));
  const suppliers = new Map((data.suppliers ?? []).map((s) => [s.id, s]));
  const groups = new Map<string, ReportPurchase[]>();
  for (const p of orders) groups.set(p.supplierId, [...(groups.get(p.supplierId) ?? []), p]);

  const rows = [...groups]
    .map(([supplierId, list]) => {
      // Same rules as the Suppliers module: balance = total − paid; overdue = a balance past its due date
      const owing = (p: ReportPurchase) => Math.max(0, p.total - p.paid);
      const owed = list.filter((p) => owing(p) > 0);
      const balance = owed.reduce((n, p) => n + owing(p), 0);
      const overdueAmount = owed.filter((p) => p.dueDate < today).reduce((n, p) => n + owing(p), 0);
      return {
        supplier: suppliers.get(supplierId)?.name ?? supplierId,
        category: suppliers.get(supplierId)?.category ?? "",
        orders: list.length,
        purchased: list.reduce((n, p) => n + p.total, 0),
        paid: list.reduce((n, p) => n + Math.min(p.paid, p.total), 0),
        balance,
        overdue: overdueAmount,
        nextDue: owed.map((p) => p.dueDate).sort()[0] ?? null,
        status: overdueAmount > 0 ? "Overdue" : balance > 0 ? "Pending" : "Paid",
        _href: `/suppliers/${supplierId}`,
      } satisfies ReportRow;
    })
    .sort((a, b) => b.overdue - a.overdue || b.balance - a.balance || b.purchased - a.purchased);

  const sum = (k: "orders" | "purchased" | "paid" | "balance" | "overdue") => rows.reduce((n, r) => n + r[k], 0);

  return {
    kind: "table",
    title: "Supplier purchases & balances",
    subtitle: `Orders from ${periodLabel(f.from, f.to)} · ${scopeLabel(f, lookup)} · balances as of ${formatDate(today)}`,
    columns: [
      { key: "supplier", label: "Supplier" },
      { key: "category", label: "Category" },
      { key: "orders", label: "Orders", format: "qty" },
      { key: "purchased", label: "Purchased", format: "money" },
      { key: "paid", label: "Paid", format: "money" },
      { key: "balance", label: "Balance", format: "money" },
      { key: "overdue", label: "Overdue", format: "money" },
      { key: "nextDue", label: "Next due", format: "date" },
      { key: "status", label: "Status", format: "status" },
    ],
    rows,
    totals: {
      supplier: plural(rows.length, "supplier"),
      category: null,
      orders: sum("orders"),
      purchased: sum("purchased"),
      paid: sum("paid"),
      balance: sum("balance"),
      overdue: sum("overdue"),
      nextDue: null,
      status: null,
    },
    summary: rows.length
      ? `Purchased ${lookup.money(sum("purchased"))} · still owed ${lookup.money(sum("balance"))}${sum("overdue") ? ` · ${lookup.money(sum("overdue"))} overdue` : ""}`
      : undefined,
    notes: [
      "Purchase orders dated in the period. Paid, balance and overdue are as of today, worked out from each order's due date.",
    ],
    empty: "No purchase orders in this period.",
  };
}

/* ---------------- I. Staff costs ---------------- */

function staffCostReport(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const employees = new Map((data.employees ?? []).map((e) => [e.id, e]));
  const records = (data.attendance ?? []).filter((r) => inRange(r.date, f.from, f.to) && inShop(f, r));
  // One row per employee per shop they worked at (cover shifts show at the shop they covered)
  const groups = new Map<string, AttendanceRecord[]>();
  for (const r of records) {
    const key = `${r.employeeId}|${r.shopId}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  const rows = [...groups]
    .flatMap(([key, list]) => {
      const [employeeId, shopId] = key.split("|");
      const e = employees.get(employeeId);
      if (!e) return [];
      const pays = list.map((r) => recordPay(r, e));
      const add = (fn: (p: (typeof pays)[number]) => number) => pays.reduce((n, p) => n + fn(p), 0);
      const basic = add((p) => p.basic);
      const overtimePay = add((p) => p.overtimePay);
      return [
        {
          employee: e.name,
          role: e.role,
          shop: lookup.shopLabel(shopId),
          days: pays.filter((p) => p.paid).length,
          hours: add((p) => p.normal) / 60,
          overtime: add((p) => p.overtime) / 60,
          basic,
          overtimePay,
          total: basic + overtimePay,
          pending: list.filter((r) => r.approval === "Pending" && !NO_WORK_STATUSES.includes(r.status)).length,
          _href: `/staff/${employeeId}`,
        } satisfies ReportRow,
      ];
    })
    .sort((a, b) => a.shop.localeCompare(b.shop) || b.total - a.total);

  const sum = (k: "days" | "hours" | "overtime" | "basic" | "overtimePay" | "total" | "pending") =>
    rows.reduce((n, r) => n + r[k], 0);
  const sales = data.sales
    .filter((s) => counted(s) && inRange(s.date, f.from, f.to) && inShop(f, s))
    .reduce((n, s) => n + salesAmount(s, ""), 0);
  const total = sum("total");

  return {
    kind: "table",
    title: "Staff cost report",
    subtitle: `${periodLabel(f.from, f.to)} · ${scopeLabel(f, lookup)}`,
    columns: [
      { key: "employee", label: "Employee" },
      { key: "role", label: "Role" },
      { key: "shop", label: "Business / Shop" },
      { key: "days", label: "Days worked", format: "qty" },
      { key: "hours", label: "Normal hours", format: "hours" },
      { key: "overtime", label: "Overtime hours", format: "hours" },
      { key: "basic", label: "Basic pay", format: "money" },
      { key: "overtimePay", label: "Overtime pay", format: "money" },
      { key: "total", label: "Wage cost", format: "money" },
      { key: "pending", label: "Days awaiting approval", format: "qty" },
    ],
    rows,
    totals: {
      employee: plural(new Set(rows.map((r) => r.employee)).size, "employee"),
      role: null,
      shop: null,
      days: sum("days"),
      hours: sum("hours"),
      overtime: sum("overtime"),
      basic: sum("basic"),
      overtimePay: sum("overtimePay"),
      total,
      pending: sum("pending"),
    },
    summary: rows.length
      ? `Wage cost ${lookup.money(total)}${sales ? ` · ${((total / sales) * 100).toFixed(1)}% of sales (${lookup.money(sales)})` : ""}`
      : undefined,
    notes: [
      "Only approved attendance is counted, as on the wage report. Days still awaiting approval are shown so you know the cost may go up.",
      "Wage cost is before EPF and salary advances, which come out of the employee's pay. Payslips are in Attendance › Wage reports.",
    ],
    empty: "No attendance in this period.",
  };
}

/* ---------------- J. Maintenance ---------------- */

function maintenanceReport(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const rows = (data.maintenance ?? [])
    .filter((m) => inRange(m.date, f.from, f.to) && inShop(f, m))
    .sort((a, b) => b.date.localeCompare(a.date));
  const open = rows.filter((m) => m.status === "Pending" || m.status === "In progress");
  const cost = rows.filter((m) => m.status !== "Cancelled").reduce((n, m) => n + (m.cost ?? 0), 0);

  return {
    kind: "table",
    title: "Maintenance report",
    subtitle: `${periodLabel(f.from, f.to)} · ${scopeLabel(f, lookup)}`,
    columns: [
      { key: "date", label: "Reported", format: "date" },
      { key: "issue", label: "Issue" },
      { key: "shop", label: "Business / Shop" },
      { key: "priority", label: "Priority", format: "status" },
      { key: "status", label: "Status", format: "status" },
      { key: "technician", label: "Technician" },
      { key: "completed", label: "Completed", format: "date" },
      { key: "cost", label: "Cost", format: "money" },
    ],
    rows: rows.map((m) => ({
      date: m.date,
      issue: m.issue,
      shop: lookup.shopLabel(m.shopId),
      priority: m.priority,
      status: m.status,
      technician: m.technician ?? null,
      completed: m.completedOn ?? null,
      cost: m.status === "Cancelled" ? null : (m.cost ?? null),
      _href: "/property/maintenance",
    })),
    totals: {
      date: null,
      issue: plural(rows.length, "request"),
      shop: null,
      priority: null,
      status: `${open.length} open`,
      technician: null,
      completed: null,
      cost,
    },
    summary: rows.length
      ? `${plural(open.length, "open request")} (${open.filter((m) => m.priority === "Urgent").length} urgent) · repair cost ${lookup.money(cost)}`
      : undefined,
    notes: [
      "Requests reported in the period. Cost is the repair cost entered on the request; cancelled requests aren't counted.",
      "The profit summary takes costs from Expenses, so record the repair bill there to include it in profit.",
    ],
    empty: "No maintenance requests in this period.",
  };
}

/* ---------------- K. Licences ---------------- */

function licenceReport(f: ReportFilters, data: ReportData, lookup: Lookup): Omit<TableReport, "currency"> {
  const today = data.today ?? todayLocal();
  const rows = (data.licences ?? []).filter((l) => inShop(f, l)).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  const statuses = rows.map((l) => licenceStatus(l, today));
  const count = (s: string) => statuses.filter((x) => x === s).length;

  return {
    kind: "table",
    title: "Licence expiry report",
    subtitle: `All licences as of ${formatDate(today)} · ${scopeLabel(f, lookup)}`,
    columns: [
      { key: "licence", label: "Licence" },
      { key: "shop", label: "Business / Shop" },
      { key: "number", label: "Licence no." },
      { key: "authority", label: "Issued by" },
      { key: "expiry", label: "Expires", format: "date" },
      { key: "left", label: "Days left" },
      { key: "status", label: "Status", format: "status" },
    ],
    rows: rows.map((l, i) => {
      const days = daysUntil(l.expiryDate, today);
      return {
        licence: l.type,
        shop: lookup.shopLabel(l.shopId),
        number: l.licenceNumber ?? null,
        authority: l.authority,
        expiry: l.expiryDate,
        left: days < 0 ? `${plural(-days, "day")} ago` : days === 0 ? "Today" : plural(days, "day"),
        status: statuses[i],
        _href: "/property/licences",
      };
    }),
    totals: {
      licence: plural(rows.length, "licence"),
      shop: null,
      number: null,
      authority: null,
      expiry: null,
      left: null,
      status: `${count("Expired")} expired`,
    },
    summary: rows.length
      ? `${count("Expired")} expired · ${count("Expiring soon")} expiring in the next ${EXPIRY_WARNING_DAYS} days · ${count("Pending")} pending renewal`
      : undefined,
    notes: [`Shows every licence as of today — dates don't apply. "Expiring soon" means within ${EXPIRY_WARNING_DAYS} days.`],
    empty: "No licences recorded for these shops.",
  };
}

/* ---------------- Entry point ---------------- */

export function buildReport(key: ReportKey, filters: ReportFilters, data: ReportData): Report {
  const { currency, mixed } = reportCurrency(filters, data.shops);
  const lookup = buildLookup(data.businesses, data.shops, currency);
  const build = () => {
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
      case "expenses":
        return expenseReport(filters, data, lookup);
      case "suppliers":
        return supplierReport(filters, data, lookup);
      case "staff-costs":
        return staffCostReport(filters, data, lookup);
      case "maintenance":
        return maintenanceReport(filters, data, lookup);
      case "licences":
        return licenceReport(filters, data, lookup);
    }
  };
  const report = { ...build(), currency } as Report;
  if (mixed.length) {
    report.notes = [
      ...report.notes,
      `These shops use different currencies (${mixed.join(", ")}). Amounts are added as entered and shown in ${currency}; pick one shop for exact figures.`,
    ];
  }
  return report;
}

/** Plain rows for CSV export, using the same columns as the screen. Money columns name the currency. */
export function reportToCsvRows(report: Report): (string | number)[][] {
  if (report.kind === "statement") {
    return [
      [report.title],
      [report.subtitle],
      [],
      ["Line", report.currency],
      ...report.lines.map((l) => [l.label, l.kind === "minus" ? -l.value : Math.round(l.value * 100) / 100]),
    ];
  }
  const isMoney = (f?: string) => f === "money" || f === "signedMoney";
  const head = report.columns.map((c) => (isMoney(c.format) ? `${c.label} (${report.currency})` : c.label));
  const line = (r: ReportRow) =>
    report.columns.map((c) => {
      const v = r[c.key];
      if (v === null || v === undefined) return "";
      if (typeof v !== "number") return v;
      if (c.format === "pct" || c.format === "growth" || c.format === "hours") return Number(v.toFixed(1));
      return isMoney(c.format) ? Math.round(v * 100) / 100 : v;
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
