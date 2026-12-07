/**
 * Documents attached to records (shops, staff, suppliers, expenses…): who may see, upload and delete them,
 * and the upload rules. Safe in the browser. Saving / deleting: @/lib/documents/actions.
 *
 * Permissions are the "Documents" rows in Users & Roles, one per module (e.g. "staff.documents.delete").
 */
import type { AreaId } from "@/lib/access";

/** The kind of record a document belongs to. */
export type DocOwner =
  | "shop"
  | "staff"
  | "supplier"
  | "payment"
  | "expense"
  | "dailyReport"
  | "promotion"
  | "asset"
  | "licence";

/** The Users & Roles row that controls each kind's documents. */
export const DOC_AREA: Record<DocOwner, AreaId> = {
  shop: "shops.documents",
  staff: "staff.documents",
  supplier: "suppliers.documents",
  payment: "suppliers.documents",
  expense: "expenses.documents",
  dailyReport: "sales.documents",
  promotion: "promotions.documents",
  asset: "property.documents",
  licence: "property.documents",
};

/** A saved document, as the documents panel shows it. */
export interface DocFile {
  name: string;
  sizeKb?: number;
  /** e.g. "NIC copy", "Receipt" */
  type?: string;
  /** yyyy-mm-dd or ISO */
  uploadedAt?: string;
  uploadedBy?: string;
  /** Link to the stored file, once uploads go to the server */
  url?: string;
}

/** A file picked for upload (the file itself goes to Django as multipart/form-data). */
export interface NewDocFile {
  name: string;
  sizeKb: number;
  type?: string;
}

export const MAX_DOC_MB = 10;
export const MAX_DOCS_PER_UPLOAD = 10;
export const DOC_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.doc,.docx,.xls,.xlsx,.csv";

/** Why these files can't be uploaded next to the saved ones, or null if they can. */
export function newDocsProblem(files: NewDocFile[], existing: { name: string }[]): string | null {
  if (!files.length) return "Choose at least one file.";
  if (files.length > MAX_DOCS_PER_UPLOAD) return `Upload up to ${MAX_DOCS_PER_UPLOAD} files at a time.`;
  for (const f of files) {
    const name = f.name.trim();
    if (!name || name.length > 200) return "One of the files has no name or a very long name.";
    if (f.sizeKb > MAX_DOC_MB * 1024) return `“${name}” is over ${MAX_DOC_MB} MB.`;
    if (existing.some((d) => d.name.toLowerCase() === name.toLowerCase()))
      return `“${name}” is already attached. Rename the file or delete the old one first.`;
  }
  const names = files.map((f) => f.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) return "The same file was picked twice.";
  return null;
}

/** File → what is sent with the upload. */
export const toNewDoc = (f: File, type?: string): NewDocFile => ({
  name: f.name,
  sizeKb: Math.max(1, Math.round(f.size / 1024)),
  type,
});
