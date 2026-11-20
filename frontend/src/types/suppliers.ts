/** Supplier, purchase order and supplier payment types. */

export interface SupplierRecord {
  /** Auto-generated, e.g. "SUP-001" */
  id: string;
  /** Trading name the team uses day to day */
  name: string;
  /** Registered company name */
  company: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  city: string;
  category: string;
  taxNumber?: string;
  paymentTerms: string;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  status: "Active" | "Inactive";
  notes?: string;
  /** yyyy-mm-dd */
  createdAt: string;
  createdBy: string;
}

export type PurchaseStatus = "Pending" | "Partly paid" | "Paid" | "Overdue";

export interface SupplierPurchase {
  /** Purchase order number, e.g. "PO-1014" */
  id: string;
  supplierId: string;
  date: string;
  /** Worked out from the supplier's payment terms when the order is created */
  dueDate: string;
  shop: string;
  shopId?: string;
  /** Total quantity of all lines */
  items: number;
  total: number;
  paid: number;
  /** Stored for old data only. Pages use purchaseStatus(), which works it out from the balance and due date. */
  status: PurchaseStatus;
  /** The products on the order (older sample orders have none) */
  lines?: PurchaseLine[];
  /** false = ordered, goods not received yet. Missing = received (older sample orders). */
  received?: boolean;
  receivedAt?: string;
  receivedBy?: string;
  notes?: string;
  createdBy?: string;
}

export type PaymentMethod = "Cash" | "Bank transfer" | "Cheque";

export interface SupplierPayment {
  id: string;
  supplierId: string;
  /** Purchase order this payment was made against */
  purchaseId: string;
  date: string;
  amount: number;
  method: PaymentMethod;
    /** Cheque number or bank transfer reference */
  reference?: string;
  /** Receipts, bank slips or cheque copies */
  attachments?: PaymentAttachment[];
  recordedBy: string;
}

/** A file attached to a supplier payment */
export interface PaymentAttachment {
  name: string;
  sizeKb: number;
}

export interface SupplierProduct {
  supplierId: string;
  sku: string;
  name: string;
  unit: string;
  lastCost: number;
  lastSupplied: string;
}

export interface SupplierDocument {
  id: string;
  supplierId: string;
  name: string;
  sizeKb: number;
  uploadedAt: string;
  uploadedBy: string;
}

/** One product on a purchase order. */
export interface PurchaseLine {
  productId: string;
  name: string;
  quantity: number;
  /** Cost price per unit */
  unitCost: number;
}
