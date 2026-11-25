/**
 * Company holidays (public holidays, shop closures): rules and helpers, safe in the browser.
 * Reading: getCompanyHolidays() in @/lib/attendance/data. Saving: @/lib/attendance/company-holiday-actions.
 */
import type { CompanyHoliday, CompanyHolidayKind } from "@/types/attendance";

export type { CompanyHoliday, CompanyHolidayKind };

export const COMPANY_HOLIDAY_KINDS: CompanyHolidayKind[] = ["Public holiday", "Shop closure"];

/** Does the holiday cover this shop? */
export const coversShop = (h: Pick<CompanyHoliday, "allShops" | "shopIds">, shopId: string) =>
  h.allShops || h.shopIds.includes(shopId);

/** The company holiday on this date for this shop, if any. */
export function companyHolidayOn(list: CompanyHoliday[], shopId: string, date: string): CompanyHoliday | undefined {
  return list.find((h) => date >= h.startDate && date <= h.endDate && coversShop(h, shopId));
}

/** Company holidays on a date that touch any of these shops (for the daily attendance notice). */
export function companyHolidaysOn(list: CompanyHoliday[], shopIds: string[], date: string): CompanyHoliday[] {
  return list.filter((h) => date >= h.startDate && date <= h.endDate && (h.allShops || h.shopIds.some((id) => shopIds.includes(id))));
}
