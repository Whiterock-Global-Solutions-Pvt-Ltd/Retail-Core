/**
 * Shared rules for Settings and Profile. Used by the forms (live feedback) and the server actions
 * (the final check). Django must apply the same limits.
 */
import type { PermissionKey } from "@/types/users";
import type { DateFormat, SettingKey, SystemSettings, UserPreferences, WeekStart } from "@/types/settings";

function formatLKR(value: number): string {
  return new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 }).format(value);
}

export const DEFAULT_SETTINGS: SystemSettings = {
  companyName: "RetailCore Holdings (Pvt) Ltd",
  companyEmail: "admin@retailcore.lk",
  companyPhone: "011 234 5678",
  companyAddress: "No. 42, Galle Road, Colombo 03",
  registrationNo: "PV 00123456",
  timeZone: "Asia/Colombo",
  dateFormat: "DD MMM YYYY",
  weekStart: "Monday",
  salesNeedApproval: true,
  cashDifferenceLimit: 5000,
  expenseApprovalLimit: 10000,
  attendanceEditsNeedApproval: true,
  defaultReorderLevel: 10,
  allowNegativeStock: false,
  minPasswordLength: 8,
  passwordExpiryDays: 0,
  maxFailedLogins: 5,
  idleTimeoutMinutes: 30,
  emailNotifications: true,
  emailSenderName: "RetailCore",
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  dailyReportSubmitted: true,
  salesAwaitingApproval: true,
  lowStock: false,
  largeCashDifference: true,
  weeklySummary: true,
};

export const TIME_ZONES = ["Asia/Colombo", "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "UTC"];
export const DATE_FORMATS: { value: DateFormat; example: string }[] = [
  { value: "DD MMM YYYY", example: "17 Nov 2026" },
  { value: "DD/MM/YYYY", example: "17/11/2026" },
  { value: "YYYY-MM-DD", example: "2026-11-17" },
];
export const WEEK_STARTS: WeekStart[] = ["Monday", "Sunday"];

/** Number settings: allowed range and unit, used for inputs, checks and audit text. */
export const NUMBER_LIMITS: Partial<
  Record<
    SettingKey,
    { min: number; max: number; unit: "LKR" | "days" | "minutes" | "attempts" | "characters" | "units" }
  >
> = {
  cashDifferenceLimit: { min: 0, max: 1_000_000, unit: "LKR" },
  expenseApprovalLimit: { min: 0, max: 10_000_000, unit: "LKR" },
  defaultReorderLevel: { min: 0, max: 100_000, unit: "units" },
  minPasswordLength: { min: 8, max: 32, unit: "characters" },
  passwordExpiryDays: { min: 0, max: 365, unit: "days" },
  maxFailedLogins: { min: 3, max: 10, unit: "attempts" },
  idleTimeoutMinutes: { min: 5, max: 480, unit: "minutes" },
};

/** Labels for the audit log and the form. */
export const SETTING_LABELS: Record<SettingKey, string> = {
  companyName: "Company name",
  companyEmail: "Company email",
  companyPhone: "Company phone",
  companyAddress: "Address",
  registrationNo: "Business registration no.",
  timeZone: "Time zone",
  dateFormat: "Date format",
  weekStart: "Week starts on",
  salesNeedApproval: "Sales records need approval",
  cashDifferenceLimit: "Cash difference limit",
  expenseApprovalLimit: "Expense approval limit",
  attendanceEditsNeedApproval: "Attendance edits need approval",
  defaultReorderLevel: "Default reorder level",
  allowNegativeStock: "Allow negative stock",
  minPasswordLength: "Minimum password length",
  passwordExpiryDays: "Password expiry",
  maxFailedLogins: "Lock after failed sign-ins",
  idleTimeoutMinutes: "Sign out after idle",
  emailNotifications: "Email notifications",
  emailSenderName: "Email sender name",
};

/** A setting's value as text, e.g. "LKR 5,000", "On", "Never". */
export function settingText(key: SettingKey, value: SystemSettings[SettingKey]): string {
  if (typeof value === "boolean") return value ? "On" : "Off";
  if (typeof value === "number") {
    if (key === "passwordExpiryDays" && value === 0) return "Never";
    const unit = NUMBER_LIMITS[key]?.unit;
    return unit === "LKR"
      ? `LKR ${formatLKR(value)}`
      : `${formatLKR(value)}${unit && unit !== "units" ? ` ${unit}` : ""}`;
  }
  return value || "—";
}

export type SettingErrors = Partial<Record<SettingKey, string>>;

export function checkSettings(s: SystemSettings): SettingErrors {
  const e: SettingErrors = {};
  if (s.companyName.trim().length < 2) e.companyName = "Enter the company name.";
  if (s.companyEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.companyEmail.trim()))
    e.companyEmail = "Enter a valid email address.";
  if (!TIME_ZONES.includes(s.timeZone)) e.timeZone = "Choose a time zone.";
  if (!DATE_FORMATS.some((f) => f.value === s.dateFormat)) e.dateFormat = "Choose a date format.";
  if (!WEEK_STARTS.includes(s.weekStart)) e.weekStart = "Choose a day.";
  for (const [key, limit] of Object.entries(NUMBER_LIMITS) as [SettingKey, { min: number; max: number }][]) {
    const v = s[key] as number;
    if (!Number.isFinite(v) || !Number.isInteger(v)) e[key] = "Enter a whole number.";
    else if (v < limit.min || v > limit.max)
      e[key] = `Enter a number from ${formatLKR(limit.min)} to ${formatLKR(limit.max)}.`;
  }
  if (s.emailNotifications && s.emailSenderName.trim().length < 2) e.emailSenderName = "Enter the sender name.";
  return e;
}

/** Turns text from form inputs back into typed settings. */
export function cleanSettings(s: SystemSettings): SystemSettings {
  return {
    ...s,
    companyName: s.companyName.trim(),
    companyEmail: s.companyEmail.trim().toLowerCase(),
    companyPhone: s.companyPhone.trim(),
    companyAddress: s.companyAddress.trim(),
    registrationNo: s.registrationNo.trim(),
    emailSenderName: s.emailSenderName.trim(),
  };
}

/** The email notifications a user can choose. Each is only offered if their role can act on it. */
export const NOTIFICATION_OPTIONS: {
  key: keyof UserPreferences;
  label: string;
  hint: string;
  needs?: PermissionKey;
}[] = [
  {
    key: "dailyReportSubmitted",
    label: "Daily report submitted",
    hint: "When a shop submits its end-of-day report for review",
    needs: "dailyReports.review",
  },
  {
    key: "salesAwaitingApproval",
    label: "Sales awaiting approval",
    hint: "When a daily sales record is waiting for you",
    needs: "sales.approve",
  },
  {
    key: "largeCashDifference",
    label: "Large cash difference",
    hint: "When a daily report's cash difference is over the limit",
    needs: "dailyReports.review",
  },
  { key: "lowStock", label: "Low stock", hint: "When a product falls below its reorder level", needs: "stock.manage" },
  { key: "weeklySummary", label: "Weekly summary", hint: "Sales and expenses for the week, every Monday morning" },
];

/** The tabs, and which settings live on each (for the unsaved-change dots and error jumps). */
export const SETTINGS_TABS = [
  {
    id: "business",
    label: "Business",
    fields: ["companyName", "companyEmail", "companyPhone", "companyAddress", "registrationNo"],
  },
  { id: "regional", label: "Regional", fields: ["timeZone", "dateFormat", "weekStart"] },
  {
    id: "approvals",
    label: "Approvals",
    fields: ["salesNeedApproval", "attendanceEditsNeedApproval", "cashDifferenceLimit", "expenseApprovalLimit"],
  },
  { id: "stock", label: "Stock", fields: ["defaultReorderLevel", "allowNegativeStock"] },
  {
    id: "security",
    label: "Security",
    fields: ["minPasswordLength", "passwordExpiryDays", "maxFailedLogins", "idleTimeoutMinutes"],
  },
  { id: "notifications", label: "Notifications", fields: ["emailNotifications", "emailSenderName"] },
] as const satisfies readonly { id: string; label: string; fields: readonly SettingKey[] }[];

export type SettingsTab = (typeof SETTINGS_TABS)[number]["id"];