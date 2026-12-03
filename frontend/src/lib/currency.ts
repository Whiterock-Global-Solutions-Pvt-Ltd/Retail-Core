/**
 * Shop currencies. Each shop picks one when it's set up; its daily reports show money in it.
 * Safe in the browser and on the server.
 */

export const CURRENCIES = [
  { code: "GBP", label: "British pound (£)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "USD", label: "US dollar ($)" },
  { code: "LKR", label: "Sri Lankan rupee (Rs)" },
  { code: "INR", label: "Indian rupee (₹)" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

/** Used for shops that haven't picked a currency. */
export const DEFAULT_CURRENCY: CurrencyCode = "GBP";

export const isCurrency = (code: string): code is CurrencyCode => CURRENCIES.some((c) => c.code === code);

/** The shop's currency, or the default if it has none. */
export const currencyOf = (shop?: { currency?: string } | null): CurrencyCode =>
  shop?.currency && isCurrency(shop.currency) ? shop.currency : DEFAULT_CURRENCY;

/** 1234.5 → "£1,234.50" */
export const formatCurrency = (amount: number, currency: string = DEFAULT_CURRENCY) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));

/** 1000 → "+£1,000.00", −500 → "−£500.00", 0 → "£0.00" */
export const formatSignedCurrency = (amount: number, currency: string = DEFAULT_CURRENCY) =>
  amount > 0
    ? `+${formatCurrency(amount, currency)}`
    : amount < 0
      ? `−${formatCurrency(-amount, currency)}`
      : formatCurrency(0, currency);

/** A cash difference bigger than this is flagged as large, in the shop's currency. */
export const largeDifference = (currency: string) => ({ LKR: 5000, INR: 2000 })[currency] ?? 50;
