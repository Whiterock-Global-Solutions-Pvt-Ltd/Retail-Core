/**
 * Sample company holidays. Kept on globalThis so pages and server actions share one copy.
 * Restarting the dev server resets it. Replace with GET /api/company-holidays/.
 */
import type { CompanyHoliday } from "@/types/attendance";

const holder = globalThis as typeof globalThis & { __retailcoreCompanyHolidays?: CompanyHoliday[] };

// prettier-ignore
export const companyHolidayStore: CompanyHoliday[] = (holder.__retailcoreCompanyHolidays ??= [
  { id: "CH-0001", name: "Christmas Day", kind: "Public holiday", startDate: "2026-12-25", endDate: "2026-12-25", allShops: true, shopIds: [], paid: true, createdBy: "Siva K.", createdAt: "2026-11-01T09:00:00+05:30" },
  { id: "CH-0002", name: "Annual stock-take (Kandy)", kind: "Shop closure", startDate: "2026-12-30", endDate: "2026-12-31", allShops: false, shopIds: ["SHP-KAN-001"], paid: true, notes: "Shop closed to customers; stock team works as usual.", createdBy: "Siva K.", createdAt: "2026-11-10T14:30:00+05:30" },
  { id: "CH-0003", name: "Independence Day", kind: "Public holiday", startDate: "2027-02-04", endDate: "2027-02-04", allShops: true, shopIds: [], paid: true, createdBy: "Siva K.", createdAt: "2026-11-01T09:05:00+05:30" },
  { id: "CH-0004", name: "Sinhala & Tamil New Year", kind: "Public holiday", startDate: "2027-04-13", endDate: "2027-04-14", allShops: true, shopIds: [], paid: true, createdBy: "Siva K.", createdAt: "2026-11-01T09:10:00+05:30" },
  { id: "CH-0005", name: "Store renovation", kind: "Shop closure", startDate: "2026-11-02", endDate: "2026-11-05", allShops: false, shopIds: ["SHP-NEG-006"], paid: false, createdBy: "Siva K.", createdAt: "2026-10-20T11:00:00+05:30" },
]);
