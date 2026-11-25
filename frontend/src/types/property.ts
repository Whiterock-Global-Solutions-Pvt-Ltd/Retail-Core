/** Property Management types: building assets, maintenance requests, waste collection and licences. */

/** A file attached to a property record (manual, warranty, certificate, licence copy…). */
export interface PropertyAttachment {
  name: string;
  sizeKb: number;
}

export type AssetStatus = "Operational" | "Needs repair" | "Out of service" | "Retired";

/** Equipment or fixtures in a shop building: air con, lifts, fire systems, freezers… */
export interface PropertyAsset {
  /** e.g. "AST-0004" */
  id: string;
  businessId: string;
  shopId: string;
  name: string;
  /** Asset type, e.g. HVAC, Electrical. Free text with suggestions. */
  type: string;
  /** Where in the building, e.g. "Ground floor, back store" */
  location: string;
  /** Who looks after it */
  assignedTo?: string;
  contact?: string;
  serialNumber?: string;
  /** yyyy-mm-dd */
  warrantyExpiry?: string;
  status: AssetStatus;
  notes?: string;
  documents: PropertyAttachment[];
  /** ISO date-time */
  createdAt: string;
  createdBy: string;
}

export type MaintenancePriority = "Urgent" | "Medium" | "Low";
export type MaintenanceStatus = "Pending" | "In progress" | "Completed" | "Cancelled";

export interface MaintenanceRequest {
  /** e.g. "MNT-0012" */
  id: string;
  businessId: string;
  shopId: string;
  /** yyyy-mm-dd the issue was reported */
  date: string;
  /** Short description of the issue, e.g. "Leak in staff toilet" */
  issue: string;
  /** The asset it concerns, if any */
  assetId?: string;
  /** Where the issue is, when it isn't a registered asset */
  location?: string;
  priority: MaintenancePriority;
  technician?: string;
  /** Repair cost in LKR, once known */
  cost?: number;
  status: MaintenanceStatus;
  notes?: string;
  /** yyyy-mm-dd the work was completed */
  completedOn?: string;
  reportedBy: string;
  createdAt: string;
}

export type WasteType = "General" | "Recycling" | "Food / organic" | "Hazardous" | "Bulky items";
export type WasteStatus = "Scheduled" | "Collected" | "Missed" | "Cancelled";

export interface WasteCollection {
  /** e.g. "WST-0003" */
  id: string;
  businessId: string;
  shopId: string;
  /** yyyy-mm-dd pick-up date */
  date: string;
  wasteType: WasteType;
  /** Collection company or council service */
  collector?: string;
  contactName: string;
  phone: string;
  /** Collection point, e.g. "Rear service entrance" */
  address: string;
  status: WasteStatus;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

/** What is saved. Expired / Expiring soon are worked out from the expiry date. */
export type LicenceSavedStatus = "Active" | "Pending";
/** What the screens show. */
export type LicenceStatus = "Active" | "Pending" | "Expiring soon" | "Expired";

export interface PropertyLicence {
  /** e.g. "LIC-0005" */
  id: string;
  businessId: string;
  shopId: string;
  /** e.g. "Trade licence", "Fire safety certificate" */
  type: string;
  /** The number printed on the licence */
  licenceNumber?: string;
  authority: string;
  /** yyyy-mm-dd */
  issueDate: string;
  expiryDate: string;
  /** Pending = applied for / renewal in progress */
  status: LicenceSavedStatus;
  notes?: string;
  documents: PropertyAttachment[];
  createdBy: string;
  createdAt: string;
}
