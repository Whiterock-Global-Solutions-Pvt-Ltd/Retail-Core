/**
 * Top-bar notifications: things waiting for someone to act, inside the current Business / Shop scope.
 * Built from the mock data today; later this can be one Django endpoint, e.g. GET /api/notifications/.
 */
import type { Business, Shop } from "@/types";
import { getReports } from "@/lib/report-data";
import { getSalesRecords } from "@/lib/sales-data";
import { getProducts } from "@/lib/stock-data";
import { stockStatus } from "@/lib/stock";
import { scopeByShop, scopeSales, type Scope } from "@/lib/scope";

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
  count: number;
  tone: "info" | "warning" | "danger";
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export async function getNotifications(scope: Scope, shops: Shop[], businesses: Business[]): Promise<AppNotification[]> {
  const [reports, sales, products] = await Promise.all([getReports(), getSalesRecords(), getProducts()]);

  const toReview = scopeByShop(reports, scope, shops).filter((r) => r.status === "Submitted").length;
  const pendingSales = scopeSales(sales, scope, shops, businesses).filter((s) => s.status === "Pending").length;
  const active = scopeByShop(products, scope, shops).filter((p) => p.active);
  const out = active.filter((p) => stockStatus(p) === "Out of stock").length;
  const low = active.filter((p) => ["Low stock", "Reorder level"].includes(stockStatus(p))).length;

  const list: AppNotification[] = [
    {
      id: "reports",
      title: "Daily reports to review",
      detail: `${plural(toReview, "report")} submitted and waiting for a manager`,
      href: "/daily-reports/review",
      count: toReview,
      tone: "info",
    },
    {
      id: "sales",
      title: "Sales awaiting approval",
      detail: `${plural(pendingSales, "daily sales record")} still pending`,
      href: "/sales",
      count: pendingSales,
      tone: "warning",
    },
    {
      id: "out",
      title: "Out of stock",
      detail: `${plural(out, "product")} with nothing left`,
      href: "/stock/movements",
      count: out,
      tone: "danger",
    },
    {
      id: "low",
      title: "Low stock",
      detail: `${plural(low, "product")} at or below the reorder level`,
      href: "/stock/movements",
      count: low,
      tone: "warning",
    },
  ];
  return list.filter((n) => n.count > 0);
}
