/** Shop Management types. */

export interface ShopDocument {
  /** File name */
  name: string;
  /** One of SHOP_DOCUMENT_TYPES, e.g. "Trade licence" */
  type: string;
}

/** Full shop record used by Shop Management (list, details, add/edit). */
export interface ShopRecord {
  id: string;
  name: string;
  businessId: string;
  business: string;
  manager: string;
  /** Main contact number */
  phone: string;
  /** Extra contact numbers (landline, second mobile…) */
  otherPhones?: string[];
  email?: string;
  address?: string;
  /** 5-digit Sri Lankan postal code */
  postalCode?: string;
  city: string;
  /** 24h "HH:mm" */
  openingTime: string;
  /** 24h "HH:mm" */
  closingTime: string;
  workingDays: string[];
  /** yyyy-mm-dd */
  openingDate?: string;
  status: "Active" | "Inactive";
  /** ISO code the shop trades in, e.g. "GBP" (see CURRENCIES). Missing = GBP. */
  currency?: string;
  notes?: string;
  /** Uploaded documents (registration, lease, licence…) */
  documents?: ShopDocument[];
  /** yyyy-mm-dd or ISO date */
  createdAt: string;
  createdBy: string;
}
