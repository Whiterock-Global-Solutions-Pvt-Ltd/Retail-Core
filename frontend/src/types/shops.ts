/** Shop Management types. */

export interface ShopDocument {
  /** File name */
  name: string;
  /** One of SHOP_DOCUMENT_TYPES, e.g. "Trade licence" */
  type: string;
}

/** A delivery app / service the shop sells through. */
export interface DeliveryPlatformLink {
  /** One of DELIVERY_PLATFORMS, e.g. "Uber Eats" */
  platform: string;
  /** The shop's store ID or page link on that platform */
  storeId?: string;
  /** Only for platform "Other": what it's called */
  otherName?: string;
}

/** How customers get orders from the shop, and when suppliers deliver stock to it. */
export interface ShopDelivery {
  /** Shop → customers */
  customerDelivery: boolean;
  platforms: DeliveryPlatformLink[];
  /** Suppliers → shop: days stock can be delivered (WEEK_DAYS values) */
  supplierDays: string[];
  /** Receiving window, 24h "HH:mm" */
  receiveFrom?: string;
  receiveTo?: string;
  /** Who drivers call on arrival */
  receivingContact?: string;
  receivingPhone?: string;
  /** e.g. "Use the rear entrance" */
  instructions?: string;
}

/** How the shop gets rid of its waste. */
export interface ShopWaste {
  /** One of WASTE_METHODS, e.g. "External" */
  method: string;
  /** Collection company. Only when an external company collects (method "External" or "Both") */
  provider?: string;
  /** One of WASTE_FREQUENCIES, e.g. "Weekly". External collection only */
  frequency?: string;
  /** yyyy-mm-dd. External collection only */
  nextCollection?: string;
  /** Where waste is kept until it's removed, e.g. "Bins behind the rear entrance" */
  storageLocation?: string;
  notes?: string;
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
  /** Customer delivery platforms and supplier delivery rules. Missing = not set up yet. */
  delivery?: ShopDelivery;
  /** Waste management method and collection details. Missing = not set up yet. */
  waste?: ShopWaste;
  /** Uploaded documents (registration, lease, licence…) */
  documents?: ShopDocument[];
  /** Suppliers added together with the shop (SupplierRecord IDs, e.g. "SUP-008") */
  supplierIds?: string[];
  /** yyyy-mm-dd or ISO date */
  createdAt: string;
  createdBy: string;
}
