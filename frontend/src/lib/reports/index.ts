import type {
  Business,
  DailyReport,
  ReportExtras,
  ReportInput,
  ReportNotes,
  ReportStatus,
  SalesRecord,
  Shop,
} from "@/types/index";
import { todayLocal } from "@/lib/stock";

const addDays = (date: string, days: number) => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

const formatLKR = (amount: number) =>
  new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 2 }).format(amount);

export const REPORT_PAGE_SIZE = 10;
export const REPORT_STATUSES: ReportStatus[] = ["Draft", "Submitted", "Reviewed", "Rejected"];
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
/** A cash difference bigger than this is flagged as large. */
export const LARGE_DIFFERENCE = 5000;

export const NOTE_FIELDS: { key: keyof ReportNotes; label: string; placeholder: string }[] = [
  { key: "stock", label: "Stock issues", placeholder: "Shortages, damaged goods…" },
  { key: "staff", label: "Staff issues", placeholder: "Absences, late arrivals…" },
  { key: "customer", label: "Customer complaints", placeholder: "What happened and how it was handled" },
  { key: "maintenance", label: "Maintenance issues", placeholder: "Equipment, building, power…" },
  { key: "general", label: "General notes", placeholder: "Explain any cash difference here" },
];

export const emptyNotes = (): ReportNotes => ({ stock: "", staff: "", customer: "", maintenance: "", general: "" });

export type ExtraNumberKey = Exclude<keyof ReportExtras, "openingTime" | "closingTime">;

/** The daily sheet's extra columns, grouped as they appear on the form and report page. */
export const EXTRA_GROUPS: {
  title: string;
  fields: { key: ExtraNumberKey; label: string; kind: "money" | "count" }[];
}[] = [
  {
    title: "Till activity",
    fields: [
      { key: "voidsAmount", label: "Voids", kind: "money" },
      { key: "voidsCount", label: "No. of voids", kind: "count" },
      { key: "noSaleCount", label: "No sale", kind: "count" },
    ],
  },
  {
    title: "Bill payments",
    fields: [
      { key: "paypoint", label: "PayPoint", kind: "money" },
      { key: "payzone", label: "Payzone", kind: "money" },
    ],
  },
  {
    title: "Product sales",
    fields: [
      { key: "milk", label: "Milk", kind: "money" },
      { key: "sandwich", label: "Sandwich", kind: "money" },
      { key: "bestway", label: "Bestway", kind: "money" },
      { key: "bread", label: "Bread", kind: "money" },
      { key: "dfs", label: "DFS", kind: "money" },
      { key: "cake", label: "Cake", kind: "money" },
    ],
  },
];

export const EXTRA_FIELDS = EXTRA_GROUPS.flatMap((g) => g.fields);

export const emptyExtras = (): ReportExtras => ({
  openingTime: "",
  closingTime: "",
  voidsAmount: 0,
  voidsCount: 0,
  noSaleCount: 0,
  paypoint: 0,
  payzone: 0,
  milk: 0,
  sandwich: 0,
  bestway: 0,
  bread: 0,
  dfs: 0,
  cake: 0,
});

/** "17:05" → "5:05 PM"; "" → "—" */
export function formatTime(hhmm: string): string {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return "—";
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export interface ReportFigures {
  totalSales: number;
  expectedCash: number;
  difference: number;
}

/** Expected cash = opening + cash sales − expenses. Difference = closing − expected. */
export function reportFigures(r: {
  openingCash: number;
  cashSales: number;
  cardSales: number;
  otherSales: number;
  expenses: number;
  closingCash: number;
}): ReportFigures {
  const expectedCash = r.openingCash + r.cashSales - r.expenses;
  return {
    totalSales: r.cashSales + r.cardSales + r.otherSales,
    expectedCash,
    difference: r.closingCash - expectedCash,
  };
}

/** "−500", "+200", "0" */
export const formatSignedLKR = (n: number) => (n > 0 ? `+${formatLKR(n)}` : n < 0 ? `−${formatLKR(-n)}` : "0");

/**
 * Daily reports are the shop's end-of-day record: the day's sales and the cash count.
 * Every report except a Draft counts in sales totals, the dashboard and Reports.
 */
export const isCountedReport = (r: Pick<DailyReport, "status">) => r.status !== "Draft";

/**
 * The counted daily reports as sales rows (one per shop per day), for the sales totals in the
 * dashboard and Reports. Shop and business are names, like on a sales record.
 */
export function reportSales(reports: DailyReport[], shops: Shop[], businesses: Business[]): SalesRecord[] {
  const shopById = new Map(shops.map((s) => [s.id, s]));
  const bizName = new Map(businesses.map((b) => [b.id, b.name]));
  return reports.filter(isCountedReport).map((r) => {
    const shop = shopById.get(r.shopId);
    return {
      id: r.id,
      date: r.date,
      biz: bizName.get(shop?.businessId ?? r.businessId) ?? "",
      shop: shop?.name ?? r.shopId,
      cash: r.cashSales,
      card: r.cardSales,
      other: r.otherSales,
      by: r.preparedBy,
      status: "Saved",
      savedAt: r.submittedAt,
    };
  });
}

/** Reports can be edited until a manager marks them Reviewed. */
export const canEditReport = (r: Pick<DailyReport, "status">) => r.status !== "Reviewed";
/** Only drafts can be deleted; anything submitted stays for the audit trail. */
export const canDeleteReport = (r: Pick<DailyReport, "status">) => r.status === "Draft";

export const DATE_RANGES = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7", label: "Last 7 days" },
  { value: "month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "all", label: "All time" },
];

/** [from, to] as YYYY-MM-DD, inclusive; null = no limit. */
export function rangeBounds(range: string, today = todayLocal()): [string, string] | null {
  const month = today.slice(0, 7);
  switch (range) {
    case "today":
      return [today, today];
    case "yesterday": {
      const y = addDays(today, -1);
      return [y, y];
    }
    case "7":
      return [addDays(today, -6), today];
    case "month":
      return [`${month}-01`, today];
    case "last-month": {
      const lastDay = addDays(`${month}-01`, -1);
      return [`${lastDay.slice(0, 7)}-01`, lastDay];
    }
    default:
      return null;
  }
}

export interface ReportCheck {
  type: "ok" | "warn" | "err";
  text: string;
}

/**
 * The rules for a daily report. The form shows these as a live checklist and the
 * server actions refuse to save while any "err" remains. Drafts only need a shop and date.
 */
export function checkReport(
  input: ReportInput,
  ctx: { reports: DailyReport[]; editing?: DailyReport; today?: string },
): ReportCheck[] {
  const list: ReportCheck[] = [];
  const add = (type: ReportCheck["type"], text: string) => list.push({ type, text });
  const today = ctx.today ?? todayLocal();

  if (!input.shopId) add("err", "Choose a shop");
  if (!input.date) add("err", "Choose the report date");
  else if (input.date > today) add("err", "Report date can't be in the future");
  else if (ctx.reports.some((r) => r.id !== ctx.editing?.id && r.shopId === input.shopId && r.date === input.date)) {
    add("err", `A report already exists for this shop on ${formatDate(input.date)}`);
  }
  // Everything above is needed even for a draft; everything below may wait until it's submitted.
  const coreCount = list.length;

  const salesFields = [
    ["cashSales", "cash sales"],
    ["cardSales", "card sales"],
    ["otherSales", "other payment sales"],
  ] as const;
  for (const [key, label] of salesFields) {
    if (input[key] === null) add("err", `Enter the total ${label} (0 if none)`);
    else if (input[key]! < 0) add("err", `Total ${label} can't be negative`);
  }
  const salesEntered = salesFields.every(([key]) => input[key] !== null);
  if (salesEntered) {
    const total = (input.cashSales ?? 0) + (input.cardSales ?? 0) + (input.otherSales ?? 0);
    add(total > 0 ? "ok" : "warn", total > 0 ? `Total sales ${formatLKR(total)}` : "No sales entered for the day");
  }

  if (input.openingCash === null) add("err", "Enter the opening cash balance");
  else if (input.openingCash < 0) add("err", "Opening cash can't be negative");
  if (input.expenses === null) add("err", "Enter the cash expenses (0 if none)");
  else if (input.expenses < 0) add("err", "Expenses can't be negative");
  if (input.closingCash === null) add("err", "Enter the closing cash balance");
  else if (input.closingCash < 0) add("err", "Closing cash can't be negative");

  const extras = input.extras ?? emptyExtras();
  for (const f of EXTRA_FIELDS) {
    const v = extras[f.key];
    if (!Number.isFinite(v) || v < 0) add("err", `${f.label} can't be negative`);
    else if (f.kind === "count" && !Number.isInteger(v)) add("err", `${f.label} must be a whole number`);
  }
  const timeOk = (t: string) => t === "" || /^\d{2}:\d{2}$/.test(t);
  if (!timeOk(extras.openingTime) || !timeOk(extras.closingTime)) add("err", "Enter opening and closing times as HH:MM");
  else if (extras.openingTime && extras.closingTime && extras.closingTime <= extras.openingTime) {
    add("warn", "Closing time is before the opening time");
  }

  if (salesEntered && input.openingCash !== null && input.expenses !== null && input.closingCash !== null) {
    const { difference } = reportFigures({
      openingCash: input.openingCash,
      cashSales: input.cashSales ?? 0,
      cardSales: input.cardSales ?? 0,
      otherSales: input.otherSales ?? 0,
      expenses: input.expenses,
      closingCash: input.closingCash,
    });
    if (difference === 0) add("ok", "Cash balances — no difference");
    else if (!input.notes.general.trim()) {
      add("err", `Cash difference of LKR ${formatSignedLKR(difference)} — explain it in General notes`);
    } else {
      add(
        Math.abs(difference) > LARGE_DIFFERENCE ? "warn" : "ok",
        `Cash difference of LKR ${formatSignedLKR(difference)} explained`,
      );
    }
  }

  // A draft can be saved unfinished: its later problems are warnings until it's submitted.
  if (!input.submit) {
    return list.map((c, i) => (i >= coreCount && c.type === "err" ? { ...c, type: "warn" as const } : c));
  }
  return list;
}