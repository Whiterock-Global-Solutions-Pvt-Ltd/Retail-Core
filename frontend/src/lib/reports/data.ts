/**
 * Read functions for daily reports. Used by server components (pages).
 * They read the in-memory mock data today; swap the bodies for Django API calls later, e.g.
 *   const res = await fetch(`${process.env.API_URL}/api/daily-reports/`, { cache: "no-store" });
 *   return res.json();
 */
import type { DailyReport } from "@/types/index";
import { connection } from "next/server";
import { mockReports } from "@/lib/mock/reports";
import { mockDailyExpenseCategories } from "@/lib/mock/data";

/** Newest date first, then newest report. */
export async function getReports(): Promise<DailyReport[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/daily-reports/
  return [...mockReports].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

/** Cash expense categories for the daily report's dropdown (built-in and custom), A–Z. */
export async function getExpenseCategories(): Promise<string[]> {
  await connection();
  // Django: GET /api/daily-expense-categories/
  return [...mockDailyExpenseCategories].sort((a, b) => a.localeCompare(b));
}

export async function getReport(id: string): Promise<DailyReport | null> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/daily-reports/<id>/   (return null on 404)
  return mockReports.find((r) => r.id === id) ?? null;
}