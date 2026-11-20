/** Expense Management types. */

export type ExpenseStatus = "Pending" | "Approved" | "Rejected";

export type ExpensePaymentMethod = "Cash" | "Card" | "Bank transfer" | "Other";

export interface ExpenseAttachment {
  name: string;
  sizeKb: number;
  /** The receipt/invoice, or any other supporting document */
  kind: "Receipt" | "Document";
}

export interface ExpenseRecord {
  /** Auto-generated, e.g. "EXP-0012" */
  id: string;
  businessId: string;
  shopId: string;
  /** yyyy-mm-dd */
  date: string;
  category: string;
  description: string;
  amount: number;
  paymentMethod: ExpensePaymentMethod;
  paidTo: string;
  invoiceNumber?: string;
  attachments: ExpenseAttachment[];
  submittedBy: string;
  /** ISO date-time */
  submittedAt: string;
  status: ExpenseStatus;
  managerComments?: string;
  notes?: string;
}

export interface ExpenseCategory {
  name: string;
  /** Default categories can be turned off but not deleted */
  isDefault: boolean;
  active: boolean;
}
