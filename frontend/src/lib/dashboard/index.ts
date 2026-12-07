/**
 * Everything the Dashboard shows, worked out on the server from each module's data,
 * inside the Business / Shop scope chosen in the top bar and limited to what the user may see.
 * Later this can be one Django endpoint (GET /api/dashboard/?business=…&shop=…) returning the same shape.
 */
import type { Business, CurrentUser, Permission, SalesRecord, Shop } from "@/types";
import { getReports } from "@/lib/reports/data";
import { getProducts } from "@/lib/stock/data";
import { getPromotions } from "@/lib/promotions/data";
import { getExpenses } from "@/lib/expenses/data";
import { getAttendance, getEmployees, getHolidays } from "@/lib/attendance/data";
import { getAllPurchases, getSuppliers } from "@/lib/suppliers/data";
import { balanceOf } from "@/lib/suppliers";
import { reportSales } from "@/lib/reports";
import { getShops } from "@/lib/shops/data";
import { getUsers } from "@/lib/users/data";
import { getNotifications } from "@/lib/notifications";
import { promotionStatus } from "@/lib/promotions";
import { addDays, formatDay, todayLocal } from "@/lib/utils/dates";
import { buildReport, growthPct, parseFilters, periodLabel, previousPeriod } from "@/lib/analytics";
import { scopeByShop, scopePromotions, scopeSales, scopeShops, type Scope } from "@/lib/scope";
import { connection } from "next/server";
import { getMaintenanceRequests, getPropertyLicences, getWasteCollections } from "@/lib/property/data";
import { licenceStatus } from "@/lib/property";

export type Tone = "info" | "warning" | "danger";

export interface AttentionItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  count: number;
  tone: Tone;
}

export interface ModuleSummary {
  /** Matches the sidebar link, so the row gets the same name, icon and permission. */
  href: string;
  /** One short line on where the module stands. Things to act on are in "Needs attention" instead. */
  summary: string;
}

/** Sales totals for one period, for the sales summary table. */
export interface SalesPeriod {
  label: string;
  /** Small text under the label, e.g. "Week before" */
  note: string;
  from: string;
  to: string;
  cash: number;
  card: number;
  other: number;
  gross: number;
  net: number;
  days: number;
}

export type ReportState = "Reviewed" | "Submitted" | "Rejected" | "Draft" | "Missing" | "Closed";

/** One row of the shops table. */
export interface ShopDetail {
  id: string;
  label: string;
  manager: string;
  status: "Active" | "Inactive";
  monthSales: number;
  growth: number | null;
  report: ReportState;
}

export interface DashboardData {
  today: string;
  /** The most recent day with sales in scope (usually yesterday — shops enter sales after closing). */
  latestDay: string;
  monthFrom: string;
  comparedFrom: string;
  comparedTo: string;
  /** Latest day, same day last week, this month, same days last month. */
  sales: SalesPeriod[];
  monthExpenses: number;
  profit: number | null;
  profitMargin: number | null;
  shops: ShopDetail[];
  attention: AttentionItem[];
  modules: ModuleSummary[];
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const gross = (s: SalesRecord) => s.cash + s.card + s.other;
const inRange = (d: string, from: string, to: string) => d >= from && d <= to;
const compactLKR = (n: number) =>
  Math.abs(n) >= 1_000_000 ? `LKR ${(n / 1_000_000).toFixed(2)}M` : `LKR ${Math.round(n).toLocaleString("en-US")}`;

export async function buildDashboard(
  user: CurrentUser,
  scope: Scope,
  allShops: Shop[],
  allBusinesses: Business[],
): Promise<DashboardData> {
  await connection(); // render per request so new Date() below is allowed (Cache Components)
  const can = (p?: Permission) => !p || user.permissions === "*" || user.permissions.includes(p);
  const today = todayLocal();

  const [
    allReports,
    allProducts,
    allPromotions,
    allExpenses,
    allAttendance,
    allEmployees,
    allHolidays,
    allPurchases,
    suppliers,
    shopRecords,
    users,
    baseNotifications,
  ] = await Promise.all([
    getReports(),
    getProducts(),
    getPromotions(),
    getExpenses(),
    getAttendance(),
    getEmployees(),
    getHolidays(),
    getAllPurchases(),
    getSuppliers(),
    getShops(),
    getUsers(),
    getNotifications(scope, allShops, allBusinesses),
  ]);

  // ---- Everything below is inside the top-bar scope ----
  const shops = scopeShops(allShops, scope);
  const shopIds = new Set(shops.map((s) => s.id));
  const shopNames = new Set(shops.map((s) => s.name));
  const bizName = new Map(allBusinesses.map((b) => [b.id, b.name]));
  // Shops are shown by their own name (the business isn't shown in the app)
  const shopLabel = (s: Shop) => s.name;

  // Sales totals come from the shops' daily reports (one per shop per day; drafts don't count)
  const sales = scopeSales(reportSales(allReports, allShops, allBusinesses), scope, allShops, allBusinesses);
  const reports = scopeByShop(allReports, scope, allShops);
  const products = scopeByShop(allProducts, scope, allShops).filter((p) => p.active);
  const promotions = scopePromotions(allPromotions, scope, allShops);
  const expenses = scopeByShop(allExpenses, scope, allShops);
  const attendance = scopeByShop(allAttendance, scope, allShops);
  const employees = scopeByShop(allEmployees, scope, allShops);
  const holidays = scopeByShop(allHolidays, scope, allShops);
  const purchases = allPurchases.filter((p) => shopNames.has(p.shop));
  const shopRows = shopRecords.filter((s) => shopIds.has(s.id));

  // ---- Dates ----
  const latestDay =
    sales
      .map((s) => s.date)
      .filter((d) => d <= today)
      .sort()
      .at(-1) ?? addDays(today, -1);
  const monthFrom = `${latestDay.slice(0, 7)}-01`;
  const [comparedFrom, comparedTo] = previousPeriod(monthFrom, latestDay);

  // ---- Sales ----
  const period = (label: string, note: string, from: string, to: string): SalesPeriod => {
    const rows = sales.filter((s) => inRange(s.date, from, to));
    const sum = (k: "cash" | "card" | "other") => rows.reduce((n, s) => n + s[k], 0);
    const grossTotal = rows.reduce((n, s) => n + gross(s), 0);
    return {
      label,
      note,
      from,
      to,
      cash: sum("cash"),
      card: sum("card"),
      other: sum("other"),
      gross: grossTotal,
      net: grossTotal,
      days: new Set(rows.map((s) => s.date)).size,
    };
  };
  const lastWeek = addDays(latestDay, -7);
  const noYear = (from: string, to: string) =>
    periodLabel(from, to)
      .replace(/ \d{4}$/, "")
      .replace(/ – /g, "–");
  const salesPeriods = [
    period(formatDay(latestDay), "Latest day", latestDay, latestDay),
    period(formatDay(lastWeek), "Week before", lastWeek, lastWeek),
    period(noYear(monthFrom, latestDay), "This month", monthFrom, latestDay),
    period(noYear(comparedFrom, comparedTo), "Last month", comparedFrom, comparedTo),
  ];
  const monthRows = sales.filter((s) => inRange(s.date, monthFrom, latestDay));

  const salesByShop = (shop: Shop, from: string, to: string) =>
    sales
      .filter((s) => s.shop === shop.name && s.biz === bizName.get(shop.businessId) && inRange(s.date, from, to))
      .reduce((n, s) => n + gross(s), 0);

  // ---- Expenses (Expenses module) ----
  const monthExpenses = expenses.filter((e) => inRange(e.date, monthFrom, latestDay)).reduce((n, e) => n + e.amount, 0);

  // ---- Profit: the same numbers as Reports → Profit summary ----
  let profit: number | null = null;
  let profitMargin: number | null = null;
  if (can("reports.view")) {
    const shopIdOf = (s: SalesRecord) =>
      allShops.find((x) => x.name === s.shop && bizName.get(x.businessId) === s.biz)?.id ?? "";
    const statement = buildReport("profit", parseFilters({ from: monthFrom, to: latestDay }, today), {
      sales: sales.map((s) => ({ ...s, shopId: shopIdOf(s), draft: false })),
      reports,
      products,
      businesses: allBusinesses.filter((b) => shops.some((s) => s.businessId === b.id)),
      shops,
      expenses,
      attendance,
      employees: allEmployees,
      today,
    } as Parameters<typeof buildReport>[2]);
    if (statement.kind === "statement") {
      const revenue = statement.lines[0]?.value ?? 0;
      profit = statement.lines.at(-1)?.value ?? null;
      profitMargin = revenue && profit !== null ? (profit / revenue) * 100 : null;
    }
  }

  // ---- Daily reports for the latest day ----
  const activeShops = shopRows.filter((s) => s.status === "Active");
  const dayReports = reports.filter((r) => r.date === latestDay && r.status !== "Draft");
  // Only active shops are expected to send a report (a draft doesn't count as sent).
  const reportedShops = activeShops.filter((s) => dayReports.some((r) => r.shopId === s.id));
  const missingReports = activeShops.filter((s) => !reportedShops.includes(s));
  const rejectedReports = reports.filter((r) => r.status === "Rejected").length;

  // ---- Stock ----
  const stockValue = products.reduce((n, p) => n + p.quantity * p.purchasePrice, 0);

  // ---- Shops table ----
  const shopDetails: ShopDetail[] = shops
    .map((shop) => {
      const record = shopRows.find((r) => r.id === shop.id);
      const monthSales = salesByShop(shop, monthFrom, latestDay);
      const report = reports.find((r) => r.shopId === shop.id && r.date === latestDay);
      // Show the real report status when there is one; an inactive shop isn't expected to send one.
      const state: ReportState = report ? report.status : record?.status === "Inactive" ? "Closed" : "Missing";
      return {
        id: shop.id,
        label: shopLabel(shop),
        manager: record?.manager ?? "—",
        status: record?.status ?? "Active",
        monthSales,
        growth: growthPct(monthSales, salesByShop(shop, comparedFrom, comparedTo)),
        report: state,
      };
    })
    .sort((a, b) => b.monthSales - a.monthSales);

  // ---- Suppliers ----
  const outstanding = purchases.reduce((n, p) => n + balanceOf(p), 0);
  const overdue = purchases.filter((p) => p.status === "Overdue");

  // ---- Staff & attendance ----
  const activeStaff = employees.filter((e) => e.status === "Active");
  const lastAttendanceDay = attendance
    .map((a) => a.date)
    .filter((d) => d <= today)
    .sort()
    .at(-1);
  const dayAttendance = attendance.filter((a) => a.date === lastAttendanceDay);
  const present = dayAttendance.filter((a) => ["Present", "Late", "Half-day"].includes(a.status)).length;
  const late = dayAttendance.filter((a) => a.status === "Late").length;
  const hoursToApprove = attendance.filter((a) => a.approval === "Pending").length;
  const leaveRequests = holidays.filter((h) => h.status === "Pending").length;
  const onLeave = holidays.filter((h) => h.status === "Approved" && inRange(today, h.startDate, h.endDate)).length;

  // ---- Promotions ----
  const promoStatus = promotions.map((p) => ({ p, status: promotionStatus(p, today) }));
  const activePromos = promoStatus.filter((x) => x.status === "Active");
  const endingSoon = activePromos.filter((x) => x.p.endDate <= addDays(today, 7)).length;
  const upcoming = promoStatus.filter((x) => x.status === "Upcoming").length;

  // ---- Needs attention (only what this user can act on) ----
  const extra: (AttentionItem & { permission?: Permission })[] = [
    {
      id: "missing-reports",
      title: "Daily reports not in",
      detail: `${missingReports.map((s) => s.name).join(", ")} (${formatDay(latestDay)})`,
      href: "/sales/daily-reports",
      count: missingReports.length,
      tone: "warning",
    },
    {
      id: "rejected-reports",
      title: "Daily reports rejected",
      detail: `${rejectedReports} to fix and resend`,
      href: "/sales/daily-reports",
      count: rejectedReports,
      tone: "warning",
    },
    {
      id: "hours",
      title: "Hours to approve",
      detail: plural(hoursToApprove, "attendance record"),
      href: "/attendance/approvals",
      count: hoursToApprove,
      tone: "info",
      permission: "attendance.approvals.approve",
    },
    {
      id: "leave",
      title: "Leave requests",
      detail: `${leaveRequests} waiting`,
      href: "/attendance/holidays",
      count: leaveRequests,
      tone: "info",
      permission: "attendance.holidays.approve",
    },
    {
      id: "overdue",
      title: "Overdue supplier payments",
      detail: `${plural(overdue.length, "order")} · ${compactLKR(overdue.reduce((n, p) => n + balanceOf(p), 0))}`,
      href: "/suppliers",
      count: overdue.length,
      tone: "danger",
      permission: "suppliers.purchases.view",
    },
    {
      id: "promos",
      title: "Promotions ending",
      detail: `${endingSoon} within 7 days`,
      href: "/promotions",
      count: endingSoon,
      tone: "info",
      permission: "promotions.list.view",
    },
  ];
  const basePermission: Record<string, Permission> = {
    reports: "sales.review.approve",
      sales: "sales.records.approve",
  "sales-attention": "sales.records.view",
    out: "stock.products.view",
    low: "stock.products.view",
  };
  // The top-bar notifications have longer wording; the dashboard keeps each item to one line.
  const SHORT: Record<string, (n: number) => Pick<AttentionItem, "title" | "detail">> = {
    reports: (n) => ({ title: "Daily reports to review", detail: `${n} submitted` }),
    sales: (n) => ({ title: "Bills to review", detail: plural(n, "saved bill") }),
    "sales-attention": (n) => ({ title: "Bills needing attention", detail: plural(n, "bill") }),
    "sales-mentions": (n) => ({ title: "You were mentioned", detail: `on ${plural(n, "bill")}` }),
    out: (n) => ({ title: "Out of stock", detail: plural(n, "product") }),
    low: (n) => ({ title: "Low stock", detail: `${plural(n, "product")} at or below reorder level` }),
  };
  const rank: Record<Tone, number> = { danger: 0, warning: 1, info: 2 };
  const attention: AttentionItem[] = [
    ...baseNotifications.map((n) => ({ ...n, ...SHORT[n.id]?.(n.count), permission: basePermission[n.id] })),
    ...extra,
  ]
    .filter((a) => a.count > 0 && can(a.permission))
    .sort((a, b) => rank[a.tone] - rank[b.tone] || b.count - a.count)
    .map(({ permission: _p, ...a }) => a); // eslint-disable-line @typescript-eslint/no-unused-vars

  // ---- One summary per sidebar module (the page hides those the user can't open) ----
  const thisMonth = salesPeriods[2];
  const change = growthPct(thisMonth.gross, salesPeriods[3].gross);
  const best = shopDetails[0];
  const inactive = shopRows.filter((s) => s.status !== "Active").map((s) => s.name);
  const countBy = (status: string) => users.filter((u) => u.status === status).length;

  // Property Management: open repairs, licences to renew, next waste pick-up (shops in scope only)
  const [maintenance, licences, waste] = await Promise.all([getMaintenanceRequests(), getPropertyLicences(), getWasteCollections()]);
  const openRepairs = scopeByShop(maintenance, scope, allShops).filter((m) => m.status === "Pending" || m.status === "In progress");
  const urgentRepairs = openRepairs.filter((m) => m.priority === "Urgent").length;
  const licenceStates = scopeByShop(licences, scope, allShops).map((l) => licenceStatus(l, today));
  const expiredLicences = licenceStates.filter((st) => st === "Expired").length;
  const expiringLicences = licenceStates.filter((st) => st === "Expiring soon").length;
  const nextPickup = scopeByShop(waste, scope, allShops)
    .filter((w) => w.status === "Scheduled" && w.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const modules: ModuleSummary[] = [
    {
      href: "/shops",
      summary: `${activeShops.length} of ${shopRows.length} active · ${plural(
        new Set(shops.map((s) => s.businessId)).size,
        "business",
        "businesses",
      )}${inactive.length ? ` · ${inactive.join(", ")} inactive` : ""}`,
    },
    {
      href: "/sales",
      summary: `${compactLKR(thisMonth.gross)} this month · ${plural(monthRows.length, "daily report")}${
        change === null ? "" : ` · ${change >= 0 ? "up" : "down"} ${Math.abs(change).toFixed(1)}%`
      }`,
    },
    { href: "/stock", summary: `${plural(products.length, "active product")} · ${compactLKR(stockValue)} at cost` },
    {
      href: "/suppliers",
      summary: `${suppliers.filter((s) => s.status === "Active").length} active · ${compactLKR(outstanding)} owed`,
    },
    { href: "/expenses", summary: `${compactLKR(monthExpenses)} this month` },
    {
      href: "/staff",
      summary: `${activeStaff.length} active · ${onLeave ? `${onLeave} on leave today` : "none on leave today"}`,
    },
    {
      href: "/attendance",
      summary: lastAttendanceDay
        ? `${present} of ${activeStaff.length} worked on ${formatDay(lastAttendanceDay)}${late ? ` · ${late} late` : ""}`
        : "No attendance recorded yet",
    },
    {
      href: "/sales/daily-reports",
      summary: `${reportedShops.length} of ${activeShops.length} shops reported for ${formatDay(latestDay)}`,
    },
    { href: "/promotions", summary: `${activePromos.length} running · ${upcoming} upcoming` },
    {
      href: "/property",
      summary: [
        `${plural(openRepairs.length, "open repair")}${urgentRepairs ? ` (${urgentRepairs} urgent)` : ""}`,
        expiredLicences || expiringLicences
          ? [expiredLicences && `${plural(expiredLicences, "licence")} expired`, expiringLicences && `${expiringLicences} expiring soon`]
              .filter(Boolean)
              .join(", ")
          : "licences up to date",
        nextPickup ? `next pick-up ${formatDay(nextPickup.date)}` : "no pick-up booked",
      ].join(" · "),
    },
    {
      href: "/reports",
      summary: best?.monthSales
        ? `Best: ${best.label}${profit !== null ? ` · profit ${compactLKR(profit)}${profitMargin !== null ? ` (${profitMargin.toFixed(1)}%)` : ""}` : ""}`
        : "No sales this month yet",
    },
    {
      href: "/users",
      summary: `${countBy("Active")} active · ${countBy("Suspended")} suspended · ${countBy("Inactive")} inactive`,
    },
  ];

  return {
    today,
    latestDay,
    monthFrom,
    comparedFrom,
    comparedTo,
    sales: salesPeriods,
    monthExpenses,
    profit,
    profitMargin,
    shops: shopDetails,
    attention,
    modules,
  };
}