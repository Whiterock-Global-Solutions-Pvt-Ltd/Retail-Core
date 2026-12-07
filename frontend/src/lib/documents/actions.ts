"use server";

/**
 * Upload and delete documents on any record. One pair of actions for every module; each kind of record
 * says where its documents are kept. Every upload and delete checks the module's Documents permission
 * (Users & Roles) and is written to the audit log.
 *
 * Django: POST   /api/<records>/<id>/documents/            (multipart/form-data, the files themselves)
 *         DELETE /api/<records>/<id>/documents/<doc id>/
 */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { mockEmployees, mockExpenses, mockShopRecords, mockSupplierDocuments, mockUser } from "@/lib/mock/data";
import { mockFormerEmployees, mockStaffDocuments } from "@/lib/mock/staff";
import { mockReports } from "@/lib/mock/reports";
import { mockPromotions } from "@/lib/mock/promotions";
import { propertyStore } from "@/lib/mock/property";
import { mockAudit } from "@/lib/mock/users";
import { supplierStore } from "@/lib/suppliers/store";
import { nextId, nowISO } from "@/lib/stock";
import { todayLocal } from "@/lib/utils/dates";
import { can } from "@/lib/users";
import { perm, type Action } from "@/lib/access";
import { DOC_AREA, newDocsProblem, type DocFile, type DocOwner, type NewDocFile } from "@/lib/documents";
import type { AuditModule } from "@/types/users";
import type { StaffDocumentType } from "@/types/staff";

export type DocResult = { ok: true; message: string } | { ok: false; error: string };

/** Where one record keeps its documents. */
interface DocHolder {
  module: AuditModule;
  /** Shown in messages and the audit log, e.g. "shop SHP-KAN-001" */
  label: string;
  businessId?: string;
  shopId?: string;
  /** Pages to refresh after a change */
  paths: string[];
  list: () => DocFile[];
  add: (files: NewDocFile[]) => void;
  remove: (name: string) => void;
}

const actor = () => mockUser; // Replace with the user from your auth session
const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function holderFor(owner: DocOwner, id: string): DocHolder | null {
  switch (owner) {
    case "shop": {
      const shop = mockShopRecords.find((s) => s.id === id);
      if (!shop) return null;
      return {
        module: "Shops",
        label: `shop ${shop.name}`,
        businessId: shop.businessId,
        shopId: shop.id,
        paths: [`/shops/${id}`],
        list: () => (shop.documents ?? []).map((d) => ({ name: d.name, type: d.type })),
        add: (files) => (shop.documents = [...(shop.documents ?? []), ...files.map((f) => ({ name: f.name, type: f.type || "Other" }))]),
        remove: (name) => (shop.documents = (shop.documents ?? []).filter((d) => !sameName(d.name, name))),
      };
    }
    case "staff": {
      const e = [...mockEmployees, ...mockFormerEmployees].find((x) => x.id === id);
      if (!e) return null;
      return {
        module: "Staff",
        label: `employee ${e.name}`,
        businessId: e.businessId,
        shopId: e.shopId,
        paths: [`/staff/${id}`, `/staff/${id}/edit`],
        list: () => mockStaffDocuments.filter((d) => d.employeeId === id),
        add: (files) => {
          for (const f of files)
            mockStaffDocuments.push({
              id: nextId("SD", mockStaffDocuments.map((d) => d.id), 3),
              employeeId: id,
              name: f.name,
              type: (f.type as StaffDocumentType) || "Other",
              sizeKb: f.sizeKb,
              uploadedAt: todayLocal(),
              uploadedBy: actor().fullName,
            });
        },
        remove: (name) => {
          const i = mockStaffDocuments.findIndex((d) => d.employeeId === id && sameName(d.name, name));
          if (i >= 0) mockStaffDocuments.splice(i, 1);
        },
      };
    }
    case "supplier": {
      return {
        module: "Suppliers",
        label: `supplier ${id}`,
        paths: [`/suppliers/${id}`, `/suppliers/${id}/edit`],
        list: () => mockSupplierDocuments.filter((d) => d.supplierId === id),
        add: (files) => {
          for (const f of files)
            mockSupplierDocuments.push({
              id: nextId("DOC", mockSupplierDocuments.map((d) => d.id), 2),
              supplierId: id,
              name: f.name,
              sizeKb: f.sizeKb,
              uploadedAt: todayLocal(),
              uploadedBy: actor().fullName,
            });
        },
        remove: (name) => {
          const i = mockSupplierDocuments.findIndex((d) => d.supplierId === id && sameName(d.name, name));
          if (i >= 0) mockSupplierDocuments.splice(i, 1);
        },
      };
    }
    case "payment": {
      const p = supplierStore.payments.find((x) => x.id === id);
      if (!p) return null;
      return {
        module: "Suppliers",
        label: `payment ${id}`,
        paths: ["/suppliers/payments", `/suppliers/${p.supplierId}`],
        list: () => p.attachments ?? [],
        add: (files) => (p.attachments = [...(p.attachments ?? []), ...files.map((f) => ({ name: f.name, sizeKb: f.sizeKb }))]),
        remove: (name) => (p.attachments = (p.attachments ?? []).filter((a) => !sameName(a.name, name))),
      };
    }
    case "expense": {
      const e = mockExpenses.find((x) => x.id === id);
      if (!e) return null;
      return {
        module: "Expenses",
        label: `expense ${id}`,
        businessId: e.businessId,
        shopId: e.shopId,
        paths: ["/expenses", `/expenses/${id}/edit`],
        list: () => e.attachments.map((a) => ({ name: a.name, sizeKb: a.sizeKb, type: a.kind })),
        add: (files) =>
          e.attachments.push(
            ...files.map((f) => ({ name: f.name, sizeKb: f.sizeKb, kind: f.type === "Receipt" ? ("Receipt" as const) : ("Document" as const) })),
          ),
        remove: (name) => (e.attachments = e.attachments.filter((a) => !sameName(a.name, name))),
      };
    }
    case "dailyReport": {
      const r = mockReports.find((x) => x.id === id);
      if (!r) return null;
      return {
        module: "Daily reports",
        label: `daily report ${id}`,
        businessId: r.businessId,
        shopId: r.shopId,
        paths: [`/sales/daily-reports/${id}`, `/sales/daily-reports/${id}/edit`],
        list: () => r.documentNames.map((name) => ({ name })),
        add: (files) => r.documentNames.push(...files.map((f) => f.name)),
        remove: (name) => (r.documentNames = r.documentNames.filter((n) => !sameName(n, name))),
      };
    }
    case "promotion": {
      const p = mockPromotions.find((x) => x.id === id);
      if (!p) return null;
      return {
        module: "Promotions",
        label: `promotion ${p.name}`,
        paths: [`/promotions/${id}`, `/promotions/${id}/edit`],
        list: () => p.documentNames.map((name) => ({ name })),
        add: (files) => p.documentNames.push(...files.map((f) => f.name)),
        remove: (name) => (p.documentNames = p.documentNames.filter((n) => !sameName(n, name))),
      };
    }
    case "asset":
    case "licence": {
      const rec =
        owner === "asset" ? propertyStore.assets.find((x) => x.id === id) : propertyStore.licences.find((x) => x.id === id);
      if (!rec) return null;
      return {
        module: "Property",
        label: `${owner} ${id}`,
        businessId: rec.businessId,
        shopId: rec.shopId,
        paths: [owner === "asset" ? "/property" : "/property/licences"],
        list: () => rec.documents,
        add: (files) => rec.documents.push(...files.map((f) => ({ name: f.name, sizeKb: f.sizeKb }))),
        remove: (name) => (rec.documents = rec.documents.filter((d) => !sameName(d.name, name))),
      };
    }
  }
}

function allowed(owner: DocOwner, action: Action) {
  return can(actor(), perm(DOC_AREA[owner], action));
}

async function log(holder: DocHolder, recordId: string, action: "Create" | "Delete", summary: string) {
  // Django writes the audit log itself, inside the same transaction as the change.
  const h = await headers();
  mockAudit.push({
    id: nextId("LOG", mockAudit.map((e) => e.id), 5),
    at: nowISO(),
    userId: actor().id,
    userName: actor().fullName,
    businessId: holder.businessId,
    shopId: holder.shopId,
    module: holder.module,
    action,
    recordId,
    changes: [],
    summary,
    ip: h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "—",
  });
}

const plural = (n: number) => `${n} document${n === 1 ? "" : "s"}`;

export async function addDocuments(owner: DocOwner, id: string, files: NewDocFile[]): Promise<DocResult> {
  if (!allowed(owner, "add")) return { ok: false, error: "You don't have permission to upload documents here." };
  const holder = holderFor(owner, id);
  if (!holder) return { ok: false, error: "This record no longer exists." };
  const clean = files.map((f) => ({ name: f.name.trim(), sizeKb: Math.max(1, Math.round(f.sizeKb)), type: f.type?.trim() || undefined }));
  const problem = newDocsProblem(clean, holder.list());
  if (problem) return { ok: false, error: problem };

  holder.add(clean);
  await log(holder, id, "Create", `${plural(clean.length)} uploaded to ${holder.label}: ${clean.map((f) => f.name).join(", ")}`);
  holder.paths.forEach((p) => revalidatePath(p));
  revalidatePath("/users/audit");
  return { ok: true, message: `${plural(clean.length)} uploaded.` };
}

export async function deleteDocument(owner: DocOwner, id: string, name: string): Promise<DocResult> {
  if (!allowed(owner, "delete")) return { ok: false, error: "You don't have permission to delete documents here." };
  const holder = holderFor(owner, id);
  if (!holder) return { ok: false, error: "This record no longer exists." };
  const doc = holder.list().find((d) => sameName(d.name, name));
  if (!doc) return { ok: false, error: "This document was already deleted." };

  holder.remove(doc.name);
  await log(holder, id, "Delete", `Document “${doc.name}” deleted from ${holder.label}`);
  holder.paths.forEach((p) => revalidatePath(p));
  revalidatePath("/users/audit");
  return { ok: true, message: `“${doc.name}” deleted.` };
}
