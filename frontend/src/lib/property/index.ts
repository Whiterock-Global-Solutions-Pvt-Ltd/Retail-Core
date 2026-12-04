/**
 * Property Management rules and helpers (safe in the browser).
 * Reading data: @/lib/property/data (server). Saving: @/lib/property/actions.
 */
import type { Tone } from "@/components/ui/Badge";
import { addDays } from "@/lib/utils/dates";
import type {
  AssetStatus,
  LicenceStatus,
  MaintenancePriority,
  MaintenanceStatus,
  PropertyLicence,
  WasteStatus,
  WasteType,
} from "@/types/property";

export type * from "@/types/property";

export const ASSET_STATUSES: AssetStatus[] = ["Operational", "Needs repair", "Out of service", "Retired"];
/** Suggestions for the free-text asset type */
export const ASSET_TYPES = [
  "HVAC",
  "Electrical",
  "Plumbing",
  "Refrigeration",
  "Fire safety",
  "Security / CCTV",
  "Lift / escalator",
  "Generator",
  "IT infrastructure",
  "Furniture & fittings",
];

export const MAINTENANCE_PRIORITIES: MaintenancePriority[] = ["Urgent", "Medium", "Low"];
export const MAINTENANCE_STATUSES: MaintenanceStatus[] = ["Pending", "In progress", "Completed", "Cancelled"];

export const WASTE_TYPES: WasteType[] = ["General", "Recycling", "Food / organic", "Hazardous", "Bulky items"];
export const WASTE_STATUSES: WasteStatus[] = ["Scheduled", "Collected", "Missed", "Cancelled"];

/** Suggestions for the free-text licence type */
export const LICENCE_TYPES = [
  "Trade licence",
  "Business registration",
  "Fire safety certificate",
  "Food handling licence",
  "Liquor licence",
  "Signboard / advertising permit",
  "Health certificate",
  "Environmental protection licence",
];
export const LICENCE_STATUSES: LicenceStatus[] = ["Active", "Pending", "Expiring soon", "Expired"];

/** A licence shows "Expiring soon" this many days before it expires. */
export const EXPIRY_WARNING_DAYS = 30;

export const MAX_FILES = 5;
export const MAX_FILE_MB = 10;
export const FILE_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx";

/** Badge colours, one place for the whole module. */
export const ASSET_TONE: Record<AssetStatus, Tone> = {
  Operational: "success",
  "Needs repair": "warning",
  "Out of service": "danger",
  Retired: "neutral",
};
export const PRIORITY_TONE: Record<MaintenancePriority, Tone> = { Urgent: "danger", Medium: "warning", Low: "neutral" };
export const MAINTENANCE_TONE: Record<MaintenanceStatus, Tone> = {
  Pending: "warning",
  "In progress": "info",
  Completed: "success",
  Cancelled: "neutral",
};
export const WASTE_TONE: Record<WasteStatus, Tone> = {
  Scheduled: "info",
  Collected: "success",
  Missed: "danger",
  Cancelled: "neutral",
};
export const LICENCE_TONE: Record<LicenceStatus, Tone> = {
  Active: "success",
  Pending: "warning",
  "Expiring soon": "warning",
  Expired: "danger",
};

/** The status to show for a licence today. An empty `today` (server render) keeps the saved status. */
export function licenceStatus(l: Pick<PropertyLicence, "status" | "expiryDate">, today: string): LicenceStatus {
  if (!today) return l.status;
  if (l.expiryDate < today) return "Expired";
  if (l.status === "Active" && l.expiryDate <= addDays(today, EXPIRY_WARNING_DAYS)) return "Expiring soon";
  return l.status;
}

/** Whole days from today until the date (negative = in the past). */
export function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

export function formatFileSize(kb: number): string {
  return kb < 1024 ? `${kb} KB` : `${(kb / 1024).toFixed(1)} MB`;
}

/** "077 123 4567", "+94 77 123 4567", "011-2345678", or an extension like "Ext 9" */
export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 && /^[+\d\s()-]+$/.test(value.trim());
}

// --- Licence added from the shop form ----------------------------------------

/**
 * A licence typed into the shop form (Shop Management › Add shop).
 * Same fields as Property › Licences › Add licence; the shop is the one being created.
 */
export interface NewLicenceInput {
  type: string;
  licenceNumber: string;
  authority: string;
  /** yyyy-mm-dd */
  issueDate: string;
  expiryDate: string;
  status: "Active" | "Pending";
  notes: string;
  /** File names and sizes. Django: send the files themselves as multipart/form-data */
  documents: { name: string; sizeKb: number }[];
}

export const emptyLicence = (): NewLicenceInput => ({
  type: "",
  licenceNumber: "",
  authority: "",
  issueDate: "",
  expiryDate: "",
  status: "Active",
  notes: "",
  documents: [],
});

/** Problems with a new licence, keyed by field (empty = fine). Same rules as the Add licence drawer. */
export function newLicenceErrors(l: NewLicenceInput): Partial<Record<keyof NewLicenceInput, string>> {
  const errors: Partial<Record<keyof NewLicenceInput, string>> = {};
  const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  if (!l.type.trim()) errors.type = "Enter the licence type.";
  if (!l.authority.trim()) errors.authority = "Enter the issuing authority.";
  if (!isDate(l.issueDate)) errors.issueDate = "Enter the issue date.";
  if (!isDate(l.expiryDate)) errors.expiryDate = "Enter the expiry date.";
  else if (isDate(l.issueDate) && l.expiryDate <= l.issueDate) errors.expiryDate = "Must be after the issue date.";
  if (l.status !== "Active" && l.status !== "Pending") errors.status = "Choose a valid status.";
  if (l.documents.length > MAX_FILES) errors.documents = `You can attach up to ${MAX_FILES} files.`;
  return errors;
}
