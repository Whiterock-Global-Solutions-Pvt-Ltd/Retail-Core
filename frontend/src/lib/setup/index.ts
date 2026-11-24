/**
 * First-run setup: the Super Admin (business owner) and their first business / shop.
 * In RetailCore a business and a shop are the same thing, so setup asks for it once.
 * Pure checks shared by the setup page (instant feedback) and the server action (the real check).
 */
import { normalisePhone } from "@/lib/users";

export interface SetupInput {
  // Owner account
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  // First business / shop
  businessName: string;
  registrationNo: string;
  currency: string;
  businessPhone: string;
  address: string;
  openingTime: string;
  closingTime: string;
  // Review
  twoFactor: boolean;
  agreed: boolean;
}

export type SetupField = keyof SetupInput;
export type SetupErrors = Partial<Record<SetupField, string>>;

export const EMPTY_SETUP: SetupInput = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  businessName: "",
  registrationNo: "",
  currency: "LKR",
  businessPhone: "",
  address: "",
  openingTime: "08:00",
  closingTime: "20:00",
  twoFactor: true,
  agreed: false,
};

export const CURRENCIES = [
  { value: "LKR", label: "LKR — Sri Lankan rupee" },
  { value: "INR", label: "INR — Indian rupee" },
  { value: "GBP", label: "GBP — British pound" },
  { value: "USD", label: "USD — US dollar" },
  { value: "EUR", label: "EUR — Euro" },
];

export const SETUP_STEPS = [
  { key: "owner", title: "Owner account", text: "Your details and password" },
  { key: "business", title: "Business / shop", text: "Name, address, currency and hours" },
  { key: "review", title: "Review & create", text: "Check everything, then finish" },
] as const;

/** Which fields belong to each step, so a step can be checked on its own. */
export const STEP_FIELDS: SetupField[][] = [
  ["fullName", "email", "phone", "password", "confirmPassword"],
  ["businessName", "registrationNo", "currency", "businessPhone", "address", "openingTime", "closingTime"],
  ["agreed"],
];

/** The part of an email before the @, e.g. "siva" from siva@shop.lk. */
export const emailName = (email: string) => email.trim().toLowerCase().split("@")[0] ?? "";

/**
 * The owner account has full access, so its password rules are stricter than for other users.
 * The owner signs in with their email, so the password mustn't contain the part before the @.
 */
export function ownerPasswordRules(password: string, confirm: string, email: string) {
  const name = emailName(email);
  return [
    { text: "At least 10 characters", ok: password.length >= 10 },
    { text: "An upper-case letter", ok: /[A-Z]/.test(password) },
    { text: "A number", ok: /\d/.test(password) },
    { text: "A symbol (e.g. ! @ #)", ok: /[^A-Za-z0-9]/.test(password) },
    { text: "Doesn't contain your email name", ok: password.length > 0 && (name.length < 3 || !password.toLowerCase().includes(name)) },
    { text: "Passwords match", ok: password.length > 0 && password === confirm },
  ];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Checks every field. Pass `fields` to check one step only. */
export function checkSetup(input: SetupInput, fields?: SetupField[]): SetupErrors {
  const e: SetupErrors = {};
  const want = (f: SetupField) => !fields || fields.includes(f);
  const optionalPhone = (value: string) => value.trim() !== "" && !normalisePhone(value);

  // Owner account
  if (want("fullName") && input.fullName.trim().length < 2) e.fullName = "Enter your full name.";
  if (want("email") && !EMAIL.test(input.email.trim())) e.email = "Enter a valid email address, e.g. name@business.lk.";
  if (want("phone") && !normalisePhone(input.phone)) e.phone = "Enter a 10-digit mobile number, e.g. 077 123 4567.";
  if (want("password")) {
    const missing = ownerPasswordRules(input.password, input.password, input.email)
      .slice(0, 5)
      .filter((r) => !r.ok);
    if (missing.length) e.password = `Password needs: ${missing.map((r) => r.text.toLowerCase()).join(", ")}.`;
  }
  if (want("confirmPassword") && (!input.confirmPassword || input.confirmPassword !== input.password))
    e.confirmPassword = "The passwords don't match.";

  // First business / shop
  if (want("businessName") && input.businessName.trim().length < 2) e.businessName = "Enter the business / shop name.";
  if (want("currency") && !CURRENCIES.some((c) => c.value === input.currency)) e.currency = "Choose a currency.";
  if (want("businessPhone") && optionalPhone(input.businessPhone)) e.businessPhone = "Enter a 10-digit number, or leave it empty.";
  if (want("address") && input.address.trim().length < 5) e.address = "Enter the address.";
  if (want("openingTime") && !TIME.test(input.openingTime)) e.openingTime = "Enter an opening time.";
  if (want("closingTime")) {
    if (!TIME.test(input.closingTime)) e.closingTime = "Enter a closing time.";
    else if (TIME.test(input.openingTime) && input.closingTime <= input.openingTime) e.closingTime = "Closing time must be after opening time.";
  }

  // Review
  if (want("agreed") && !input.agreed) e.agreed = "Tick this to confirm you understand what a Super Admin can do.";

  return e;
}
