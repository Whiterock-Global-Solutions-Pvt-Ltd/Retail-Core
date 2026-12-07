"use server";

/**
 * Create / update / review / delete for daily reports, as Next.js Server Actions.
 * They change the in-memory mock data today; swap the bodies for Django API calls later.
 * The report holds the shop's sales for the day; the server checks every figure again.
 */
import { revalidatePath } from "next/cache";
import type { DailyReport, ReportInput } from "@/types/index";
import { mockReports } from "@/lib/mock/reports";
import { mockDailyExpenseCategories, mockShops, mockUser } from "@/lib/mock/data";
import { canDeleteReport, canEditReport, categoryProblem, checkReport, tidyCategory } from "@/lib/reports";
import { nextId, nowISO } from "@/lib/stock";
import { can } from "@/lib/users";
import { currencyOf } from "@/lib/currency";

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });

function refresh() {
  revalidatePath("/sales/daily-reports", "layout");
}

function firstError(input: ReportInput, editing?: DailyReport): string | null {
  const shop = mockShops.find((s) => s.id === input.shopId);
  const checks = checkReport(input, { reports: mockReports, editing, currency: currencyOf(shop) });
  return checks.find((c) => c.type === "err")?.text ?? null;
}

/** The report's figures as entered (empty boxes on a draft are saved as 0). */
function fields(input: ReportInput) {
  const shop = mockShops.find((s) => s.id === input.shopId)!;
  return {
    date: input.date,
    businessId: shop.businessId,
    shopId: shop.id,
    openingCash: input.openingCash ?? 0,
    cashSales: input.cashSales ?? 0,
    cardSales: input.cardSales ?? 0,
    otherSales: input.otherSales ?? 0,
    expenses: input.expenses ?? 0,
    closingCash: input.closingCash ?? 0,
    extras: { ...input.extras },
    notes: {
      stock: input.notes.stock.trim(),
      staff: input.notes.staff.trim(),
      customer: input.notes.customer.trim(),
      maintenance: input.notes.maintenance.trim(),
      general: input.notes.general.trim(),
    },
  };
}

export async function createReport(input: ReportInput): Promise<ActionResult> {
  // Django: POST /api/daily-reports/  (send FormData if input.documents has files)
  if (!mockShops.some((s) => s.id === input.shopId)) return fail("Choose a shop.");
  if ((input.documents ?? []).length && !can(mockUser, "sales.documents.add")) return fail("You don't have permission to upload daily report attachments. Remove them and save again.");
  const error = firstError(input);
  if (error) return fail(`${error}.`);

  const report: DailyReport = {
    id: nextId("DR", mockReports.map((r) => r.id), 4),
    ...fields(input),
    preparedBy: mockUser.fullName,
    documentNames: (input.documents ?? []).map((f) => f.name),
    status: input.submit ? "Submitted" : "Draft",
    submittedAt: input.submit ? nowISO() : undefined,
    createdAt: nowISO(),
  };
  mockReports.push(report);
  refresh();
  return { ok: true, id: report.id };
}

export async function updateReport(id: string, input: ReportInput): Promise<ActionResult> {
  // Django: PATCH /api/daily-reports/<id>/
  const report = mockReports.find((r) => r.id === id);
  if (!report) return fail("Report not found.");
  if (!canEditReport(report)) return fail("This report has been reviewed, so it can't be changed.");
  if (!mockShops.some((s) => s.id === input.shopId)) return fail("Choose a shop.");
  if (!input.submit && report.status !== "Draft") {
    return fail("This report has already been submitted — save it by resubmitting.");
  }
  if ((input.documents ?? []).length && !can(mockUser, "sales.documents.add")) return fail("You don't have permission to upload daily report attachments. Remove them and save again.");
  const error = firstError(input, report);
  if (error) return fail(`${error}.`);

  Object.assign(report, fields(input));
  const added = (input.documents ?? []).map((f) => f.name);
  if (added.length) report.documentNames = [...report.documentNames, ...added];
  if (input.submit) {
    // Submitting (or resubmitting after a rejection) sends it back to the manager.
    report.status = "Submitted";
    report.submittedAt = nowISO();
  }
  refresh();
  return { ok: true, id };
}

export type CategoryResult = { ok: true; name: string } | { ok: false; error: string };

/**
 * Adds a custom cash expense category. It stays in the daily report's dropdown from then on,
 * for every shop. A name that already exists in other capitals returns the existing one.
 */
export async function addExpenseCategory(raw: string): Promise<CategoryResult> {
  // Django: POST /api/daily-expense-categories/ { name }
  const tidy = tidyCategory(raw);
  const problem = categoryProblem(tidy);
  if (problem) return { ok: false, error: `${problem}.` };
  const existing = mockDailyExpenseCategories.find((c) => c.toLowerCase() === tidy.toLowerCase());
  if (existing) return { ok: true, name: existing };
  mockDailyExpenseCategories.push(tidy);
  refresh();
  return { ok: true, name: tidy };
}

export async function reviewReport(
  id: string,
  decision: "Reviewed" | "Rejected",
  comment: string,
): Promise<ActionResult> {
  // Django: POST /api/daily-reports/<id>/review/ { decision, comment }
  const report = mockReports.find((r) => r.id === id);
  if (!report) return fail("Report not found.");
  if (report.status !== "Submitted") return fail("Only submitted reports can be reviewed.");
  if (decision === "Rejected" && !comment.trim()) return fail("Say why the report is rejected, so it can be fixed.");

  report.status = decision;
  report.review = { by: mockUser.fullName, at: nowISO(), decision, comment: comment.trim() };
  refresh();
  return { ok: true, id };
}

export async function deleteReport(id: string): Promise<ActionResult> {
  // Django: DELETE /api/daily-reports/<id>/
  const index = mockReports.findIndex((r) => r.id === id);
  if (index === -1) return fail("Report not found.");
  if (!canDeleteReport(mockReports[index])) return fail("Only draft reports can be deleted.");
  mockReports.splice(index, 1);
  refresh();
  return { ok: true, id };
}