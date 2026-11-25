/**
 * Events for the dashboard calendar card, gathered from the modules that have dates:
 * company holidays, leave, licence expiries, waste pick-ups, promotions and supplier payments due.
 * Each kind only appears if the user may see the sub-tab it comes from, and only for shops in scope.
 */
import type { CurrentUser, Shop } from "@/types";
import { hasPermission, type Permission } from "@/lib/access";
import { getCompanyHolidays, getEmployees, getHolidays } from "@/lib/attendance/data";
import { getPropertyLicences, getWasteCollections } from "@/lib/property/data";
import { getPromotions } from "@/lib/promotions/data";
import { getAllPurchases, getSuppliers } from "@/lib/suppliers/data";
import { balanceOf } from "@/lib/suppliers";
import { addDays } from "@/lib/utils/dates";
import { inScope, scopeShops, type Scope } from "@/lib/scope";

import type { CalendarEvent } from "@/lib/dashboard/calendar-types";
export { CALENDAR_KINDS, type CalendarEvent, type CalendarKind } from "@/lib/dashboard/calendar-types";

/** Leave longer than this is shown on its first days only, so one long absence doesn't flood the calendar. */
const MAX_LEAVE_DAYS = 31;

export async function getCalendarEvents(user: CurrentUser, scope: Scope, shops: Shop[]): Promise<CalendarEvent[]> {
  const can = (p: Permission) => hasPermission(user.permissions, p);
  const shopName = (id?: string) => shops.find((s) => s.id === id)?.name ?? "";
  const inView = (row: { businessId?: string; shopId?: string }) => inScope(scope, row);
  const events: CalendarEvent[] = [];

  if (can("attendance.companyHolidays.view")) {
    const inScopeIds = new Set(scopeShops(shops, scope).map((s) => s.id));
    for (const h of await getCompanyHolidays()) {
      if (!h.allShops && !h.shopIds.some((id) => inScopeIds.has(id))) continue;
      const where = h.allShops ? "All shops" : h.shopIds.map(shopName).filter(Boolean).join(", ");
      for (let d = h.startDate, n = 0; d <= h.endDate && n < MAX_LEAVE_DAYS; d = addDays(d, 1), n++) {
        events.push({ id: `${h.id}-${d}`, date: d, kind: "holiday", title: h.name, detail: `${h.kind} · ${where}`, href: "/attendance/company-holidays" });
      }
    }
  }

  if (can("attendance.holidays.view")) {
    const [holidays, employees] = await Promise.all([getHolidays(), getEmployees()]);
    for (const h of holidays) {
      if (!inView(h) || (h.status !== "Approved" && h.status !== "Pending")) continue;
      const who = employees.find((e) => e.id === h.employeeId)?.name ?? h.employeeId;
      for (let d = h.startDate, n = 0; d <= h.endDate && n < MAX_LEAVE_DAYS; d = addDays(d, 1), n++) {
        events.push({
          id: `${h.id}-${d}`,
          date: d,
          kind: "leave",
          title: `${who}${h.status === "Pending" ? " (leave asked)" : " on leave"}`,
          detail: `${h.type} · ${shopName(h.shopId)}`,
          href: "/attendance/holidays",
        });
      }
    }
  }

  if (can("property.licences.view")) {
    for (const l of await getPropertyLicences()) {
      if (!inView(l)) continue;
      events.push({
        id: `${l.id}-expiry`,
        date: l.expiryDate,
        kind: "licence",
        title: `${l.type} expires`,
        detail: `${shopName(l.shopId)} · ${l.authority}`,
        href: "/property/licences",
      });
    }
  }

  if (can("property.waste.view")) {
    for (const w of await getWasteCollections()) {
      if (!inView(w) || w.status === "Cancelled") continue;
      events.push({
        id: w.id,
        date: w.date,
        kind: "waste",
        title: `${w.wasteType} waste pick-up${w.status === "Scheduled" ? "" : ` (${w.status.toLowerCase()})`}`,
        detail: `${shopName(w.shopId)}${w.collector ? ` · ${w.collector}` : ""}`,
        href: "/property/waste",
      });
    }
  }

  if (can("promotions.list.view")) {
    const allowed = new Set(scopeShops(shops, scope).map((s) => s.id));
    for (const p of await getPromotions()) {
      if (p.status !== "Active" || !(p.allShops || p.shopIds.some((id) => allowed.has(id)))) continue;
      const where = p.allShops ? "All shops" : p.shopIds.map(shopName).filter(Boolean).join(", ");
      events.push({ id: `${p.id}-start`, date: p.startDate, kind: "promotion", title: `${p.name} starts`, detail: `${p.code} · ${where}`, href: `/promotions/${p.id}` });
      events.push({ id: `${p.id}-end`, date: p.endDate, kind: "promotion", title: `${p.name} ends`, detail: `${p.code} · ${where}`, href: `/promotions/${p.id}` });
    }
  }

  if (can("suppliers.purchases.view")) {
    const [purchases, suppliers] = await Promise.all([getAllPurchases(), getSuppliers()]);
    for (const po of purchases) {
      const shop = shops.find((s) => s.id === po.shopId || s.name === po.shop);
      if (balanceOf(po) <= 0 || (shop && !inView({ businessId: shop.businessId, shopId: shop.id }))) continue;
      events.push({
        id: `${po.id}-due`,
        date: po.dueDate,
        kind: "payment",
        title: `Pay ${suppliers.find((s) => s.id === po.supplierId)?.name ?? po.supplierId}`,
        detail: `${po.id} · LKR ${balanceOf(po).toLocaleString("en-US")} due · ${po.shop}`,
        href: "/suppliers/purchases",
      });
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
