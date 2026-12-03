/**
 * Sample daily reports so the Daily Reports screens run before the Django API is connected.
 * Sales figures match the sample sales records (SR-104xx) for the same shop and date.
 *
 * Kept on globalThis so pages and server actions share ONE copy in memory
 * (Next.js can bundle this file twice). Changes reset when the server restarts.
 */
import type { DailyReport, ReportExtras, ReportNotes } from "@/types/index";
import { emptyExtras } from "@/lib/reports";

const notes = (n: Partial<ReportNotes> = {}): ReportNotes => ({
  stock: "",
  staff: "",
  customer: "",
  maintenance: "",
  general: "",
  ...n,
});
const reviewed = (at: string, comment = "") => ({ by: "Siva K.", at, decision: "Reviewed" as const, comment });

// prettier-ignore
const seed: DailyReport[] = [
  { id: "DR-2031", date: "2026-11-14", businessId: "b1", shopId: "SHP-GAL-002", preparedBy: "Kasun D.", openingCash: 20000, cashSales: 72100, cardSales: 79800, otherSales: 4600, expenses: 9500, closingCash: 82600, notes: notes(), documentNames: [], status: "Reviewed", submittedAt: "2026-11-14T21:10:00+05:30", review: reviewed("2026-11-15T09:20:00+05:30"), createdAt: "2026-11-14T20:40:00+05:30" },
  { id: "DR-2032", date: "2026-11-14", businessId: "b4", shopId: "SHP-NEG-006", preparedBy: "Dilan S.", openingCash: 15000, cashSales: 51200, cardSales: 126500, otherSales: 0, expenses: 4200, closingCash: 62000, notes: notes(), documentNames: [], status: "Reviewed", submittedAt: "2026-11-14T20:55:00+05:30", review: reviewed("2026-11-15T09:25:00+05:30"), createdAt: "2026-11-14T20:30:00+05:30" },
  { id: "DR-2034", date: "2026-11-15", businessId: "b1", shopId: "SHP-KAN-001", preparedBy: "Nimal P.", openingCash: 25000, cashSales: 108700, cardSales: 95100, otherSales: 11800, expenses: 31400, closingCash: 102300, notes: notes({ stock: "Keeri Samba running low — PO raised." }), documentNames: ["cash-count-15-11.jpg"], status: "Reviewed", submittedAt: "2026-11-15T21:30:00+05:30", review: reviewed("2026-11-16T08:50:00+05:30", "All good."), createdAt: "2026-11-15T21:00:00+05:30" },
  { id: "DR-2035", date: "2026-11-15", businessId: "b2", shopId: "SHP-NUG-004", preparedBy: "Tharindu S.", openingCash: 18000, cashSales: 69300, cardSales: 88900, otherSales: 6400, expenses: 7800, closingCash: 79500, notes: notes(), documentNames: [], status: "Reviewed", submittedAt: "2026-11-15T21:05:00+05:30", review: reviewed("2026-11-16T09:00:00+05:30"), createdAt: "2026-11-15T20:45:00+05:30" },
  { id: "DR-2036", date: "2026-11-15", businessId: "b2", shopId: "SHP-COL-003", preparedBy: "Anushka R.", openingCash: 20000, cashSales: 81000, cardSales: 97250, otherSales: 7700, expenses: 15000, closingCash: 86200, notes: notes({ general: "LKR 200 over — customer left change." }), documentNames: [], status: "Reviewed", submittedAt: "2026-11-15T21:15:00+05:30", review: reviewed("2026-11-16T09:05:00+05:30", "Noted."), createdAt: "2026-11-15T20:55:00+05:30" },
  { id: "DR-2037", date: "2026-11-16", businessId: "b3", shopId: "SHP-KUR-005", preparedBy: "Sachini M.", openingCash: 10000, cashSales: 38600, cardSales: 54200, otherSales: 3100, expenses: 0, closingCash: 48600, notes: notes(), documentNames: [], status: "Draft", createdAt: "2026-11-16T20:30:00+05:30" },
  { id: "DR-2038", date: "2026-11-16", businessId: "b4", shopId: "SHP-NEG-006", preparedBy: "Dilan S.", openingCash: 15000, cashSales: 45000, cardSales: 138000, otherSales: 0, expenses: 6990, closingCash: 51010, notes: notes({ general: "Short at closing, not sure why." }), documentNames: [], status: "Rejected", submittedAt: "2026-11-16T21:20:00+05:30", review: { by: "Siva K.", at: "2026-11-17T09:15:00+05:30", decision: "Rejected", comment: "Cash short by LKR 2,000. Recount the till and explain before resubmitting." }, createdAt: "2026-11-16T21:00:00+05:30" },
  { id: "DR-2039", date: "2026-11-16", businessId: "b1", shopId: "SHP-GAL-002", preparedBy: "Kasun D.", openingCash: 20000, cashSales: 76900, cardSales: 81450, otherSales: 5200, expenses: 18500, closingCash: 78400, notes: notes({ maintenance: "Freezer 2 making noise — technician booked." }), documentNames: [], status: "Reviewed", submittedAt: "2026-11-16T21:05:00+05:30", review: reviewed("2026-11-17T09:05:00+05:30"), createdAt: "2026-11-16T20:40:00+05:30" },
  { id: "DR-2040", date: "2026-11-16", businessId: "b2", shopId: "SHP-COL-003", preparedBy: "Anushka R.", openingCash: 20000, cashSales: 84200, cardSales: 102300, otherSales: 8000, expenses: 12000, closingCash: 91700, notes: notes({ general: "LKR 500 short — refund given in cash, receipt attached.", customer: "Complaint about expired yoghurt, refunded." }), documentNames: ["refund-receipt.jpg"], status: "Reviewed", submittedAt: "2026-11-16T21:12:00+05:30", review: reviewed("2026-11-17T09:10:00+05:30", "Accepted — refund receipt checked."), createdAt: "2026-11-16T20:50:00+05:30" },
  { id: "DR-2041", date: "2026-11-16", businessId: "b1", shopId: "SHP-KAN-001", preparedBy: "Nimal P.", openingCash: 25000, cashSales: 112400, cardSales: 98600, otherSales: 12500, expenses: 48250, closingCash: 89150, notes: notes({ staff: "One cashier on sick leave." }), documentNames: ["z-report-16-11.pdf"], status: "Submitted", submittedAt: "2026-11-16T21:40:00+05:30", createdAt: "2026-11-16T21:10:00+05:30" },
];

// Sample daily-sheet figures (hours, voids, bill payments, cash expenses) for some reports.
// Expense lines use each shop's own lines and add up to the report's expenses.
const sampleExtras: Record<string, Partial<ReportExtras>> = {
  "DR-2041": { openingTime: "05:16", closingTime: "22:01", voidsAmount: 47.55, voidsCount: 11, paypoint: 618.1, payzone: 592.07, expenseLines: [{ name: "Milk", amount: 6400 }, { name: "Bread", amount: 3850 }, { name: "Sandwich", amount: 8000 }, { name: "DFS", amount: 30000 }] },
  "DR-2040": { openingTime: "06:01", closingTime: "23:34", voidsAmount: 23.44, voidsCount: 15, paypoint: 195, payzone: 30, expenseLines: [{ name: "Bread", amount: 4200 }, { name: "Cake", amount: 5300 }, { name: "Sandwich", amount: 2500 }] },
  "DR-2039": { openingTime: "07:02", closingTime: "22:01", voidsAmount: 177.6, voidsCount: 14, paypoint: 121, payzone: 90, expenseLines: [{ name: "Milk", amount: 5200 }, { name: "Sandwich", amount: 3300 }, { name: "Bestway", amount: 10000 }] },
  "DR-2038": { openingTime: "07:03", closingTime: "19:02", voidsAmount: 17.64, voidsCount: 6, paypoint: 104 },
  "DR-2037": { openingTime: "07:13", closingTime: "21:59", voidsAmount: 89.65, voidsCount: 10, paypoint: 3.52 },
};
for (const r of seed) {
  if (sampleExtras[r.id]) r.extras = { ...emptyExtras(), ...sampleExtras[r.id] };
}

const store = globalThis as typeof globalThis & { __retailcoreMockReports?: DailyReport[] };
export const mockReports: DailyReport[] = (store.__retailcoreMockReports ??= seed);