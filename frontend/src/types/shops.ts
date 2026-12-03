/** Shop Management types. */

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
  notes?: string;
  /** Names of uploaded documents (registration, lease, licence…) */
  documentNames?: string[];
  /** yyyy-mm-dd or ISO date */
  createdAt: string;
  createdBy: string;
}
