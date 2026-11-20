/**
 * Payment methods shown on the New sale screen, so it runs before Django is connected.
 * Replace with GET /api/payment-methods/.
 *
 * Kept on globalThis so pages and server actions share ONE copy in memory
 * (Next.js can bundle this file twice). Changes reset when the server restarts.
 */
import type { SalePaymentMethod } from "@/types";

export const DEFAULT_PAYMENT_METHODS: SalePaymentMethod[] = [
  { id: "PM-01", name: "Cash", group: "cash", builtIn: true },
  { id: "PM-02", name: "Card", group: "card" },
  { id: "PM-03", name: "Other", group: "other" },
];

const store = globalThis as typeof globalThis & { __retailcorePaymentMethods?: SalePaymentMethod[] };

export const mockPaymentMethods: SalePaymentMethod[] = (store.__retailcorePaymentMethods ??=
  DEFAULT_PAYMENT_METHODS.map((m) => ({ ...m })));