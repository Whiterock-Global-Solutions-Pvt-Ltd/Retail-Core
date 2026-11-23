/**
 * Top-bar notifications: things waiting for someone to act, inside the current Business / Shop scope.
 * Built from the mock data today; later this can be one Django endpoint, e.g. GET /api/notifications/.
 */
import type { Business, Shop } from "@/types";
import { getReports } from "@/lib/reports/data";
import { getSalesRecords } from "@/lib/sales/data";
import { getProducts } from "@/lib/stock/data";
import { stockStatus } from "@/lib/stock";
import { scopeByShop, scopeSales, type Scope } from "@/lib/scope";
import { reviewOf, waitingOn } from "@/lib/sales";
import { mockUser } from "@/lib/mock/data";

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
  const scopedSales = scopeSales(sales, scope, shops, businesses);
  const saved = scopedSales.filter((s) => s.status === "Saved");
  const mentioned = scopedSales.filter((s) => waitingOn(s, mockUser.id));
  const lastMention = mentioned.length === 1
    ? [...(mentioned[0].thread ?? [])].reverse().find((n) => n.mentions.includes(mockUser.id))
    : undefined;
  const toReviewSales = saved.filter((s) => reviewOf(s) === "Not reviewed").length;
  const attention = saved.filter((s) => reviewOf(s) === "Needs attention").length;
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
      id: "sales-mentions",
      title: "You were mentioned",
      detail:
        mentioned.length === 1
          ? `${lastMention?.by ?? "Someone"} mentioned you on ${mentioned[0].id}`
          : `${mentioned.length} sales records where someone mentioned you`,
      href: mentioned.length === 1 ? `/sales/${mentioned[0].id}` : "/sales?review=mentions",
      count: mentioned.length,
      tone: "warning",
    },
    {
      id: "sales",
      title: "Sales to review",
      detail: `${plural(toReviewSales, "saved sales record")} not reviewed yet`,
      href: "/sales?review=Not+reviewed",
      count: toReviewSales,
      tone: "info",
    },
    {
      id: "sales-attention",
      title: "Sales needing attention",
      detail: `${plural(attention, "sales record")} marked by a manager`,
      href: "/sales?review=Needs+attention",
      count: attention,
      tone: "danger",
    },
    {
      id: "out",
      title: "Out of stock",
      detail: `${plural(out, "product")} with nothing left`,
      href: "/stock/products?status=Out+of+stock",
      count: out,
      tone: "danger",
    },
    {
      id: "low",
      title: "Low stock",
      detail: `${plural(low, "product")} at or below the reorder level`,
      href: "/stock/products?status=restock",
      count: low,
      tone: "warning",
    },
  ];
  return list.filter((n) => n.count > 0);
}
