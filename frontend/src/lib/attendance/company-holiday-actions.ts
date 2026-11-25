"use server";

/** Add, edit and delete company holidays. Each checks Staff Attendance › Company holidays permissions. */
import { revalidatePath } from "next/cache";
import { mockShops, mockUser } from "@/lib/mock/data";
import { companyHolidayStore } from "@/lib/mock/company-holidays";
import { hasPermission, type Permission } from "@/lib/access";
import { nextId, nowISO } from "@/lib/stock";
import { COMPANY_HOLIDAY_KINDS } from "@/lib/attendance/company-holidays";
import type { CompanyHolidayKind } from "@/types/attendance";

export type CompanyHolidayResult = { ok: true; id: string } | { ok: false; error: string };
const fail = (error: string): CompanyHolidayResult => ({ ok: false, error });
const allowed = (p: Permission) => hasPermission(mockUser.permissions, p);
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export interface CompanyHolidayInput {
  /** Set when editing */
  id?: string;
  name: string;
  kind: CompanyHolidayKind;
  startDate: string;
  endDate: string;
  allShops: boolean;
  shopIds: string[];
  paid: boolean;
  notes: string;
}

function refresh() {
  revalidatePath("/attendance", "layout");
  revalidatePath("/dashboard");
}

export async function saveCompanyHoliday(input: CompanyHolidayInput): Promise<CompanyHolidayResult> {
  if (!allowed(input.id ? "attendance.companyHolidays.edit" : "attendance.companyHolidays.add")) {
    return fail("You don't have permission to change company holidays.");
  }
  const name = input.name.trim().replace(/\s+/g, " ");
  if (!name) return fail("Enter the holiday name.");
  if (name.length > 80) return fail("Keep the name under 80 characters.");
  if (!COMPANY_HOLIDAY_KINDS.includes(input.kind)) return fail("Choose the type of holiday.");
  if (!isDate(input.startDate) || !isDate(input.endDate)) return fail("Enter the dates.");
  if (input.endDate < input.startDate) return fail("The last day can't be before the first day.");
  const shopIds = input.allShops ? [] : input.shopIds.filter((id) => mockShops.some((s) => s.id === id));
  if (!input.allShops && !shopIds.length) return fail("Choose at least one shop, or All shops.");

  const fields = {
    name,
    kind: input.kind,
    startDate: input.startDate,
    endDate: input.endDate,
    allShops: input.allShops,
    shopIds,
    paid: input.paid,
    notes: input.notes.trim() || undefined,
  };

  // Django: PUT /api/company-holidays/{id}/  or  POST /api/company-holidays/
  if (input.id) {
    const h = companyHolidayStore.find((x) => x.id === input.id);
    if (!h) return fail("This holiday no longer exists.");
    Object.assign(h, fields);
    refresh();
    return { ok: true, id: h.id };
  }
  const id = nextId("CH", companyHolidayStore.map((h) => h.id), 4);
  companyHolidayStore.push({ id, ...fields, createdBy: mockUser.fullName, createdAt: nowISO() });
  refresh();
  return { ok: true, id };
}

export async function deleteCompanyHoliday(id: string): Promise<CompanyHolidayResult> {
  if (!allowed("attendance.companyHolidays.delete")) return fail("You don't have permission to delete company holidays.");
  const i = companyHolidayStore.findIndex((h) => h.id === id);
  if (i < 0) return fail("This holiday no longer exists.");
  // Django: DELETE /api/company-holidays/{id}/
  companyHolidayStore.splice(i, 1);
  refresh();
  return { ok: true, id };
}
