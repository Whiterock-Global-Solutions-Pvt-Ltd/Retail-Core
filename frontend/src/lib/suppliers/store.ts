/**
 * In-memory store for supplier purchase orders and payments (mock data until the Django API exists).
 * Kept on globalThis so pages and server actions share ONE copy, and changes survive hot reloads.
 * Restarting the dev server resets it to the sample data.
 */
import { mockSupplierPayments, mockSupplierPurchases } from "@/lib/mock/data";
import type { SupplierPayment, SupplierPurchase } from "@/types/suppliers";

interface SupplierStore {
  purchases: SupplierPurchase[];
  payments: SupplierPayment[];
}

const store = globalThis as typeof globalThis & { __retailcoreSupplierStore?: SupplierStore };

export const supplierStore: SupplierStore = (store.__retailcoreSupplierStore ??= {
  purchases: mockSupplierPurchases.map((p) => ({ ...p, lines: p.lines?.map((l) => ({ ...l })) })),
  payments: mockSupplierPayments.map((p) => ({ ...p })),
});