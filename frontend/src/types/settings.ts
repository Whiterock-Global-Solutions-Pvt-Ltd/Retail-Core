export type DateFormat = "DD MMM YYYY" | "DD/MM/YYYY" | "YYYY-MM-DD";
export type WeekStart = "Monday" | "Sunday";

/** System-wide settings. One copy for the whole organisation. */
export interface SystemSettings {
  // Business details (shown on printed reports and emails)
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  registrationNo: string;

  // Regional
  timeZone: string;
  dateFormat: DateFormat;
  weekStart: WeekStart;

  // Approvals
  /** A daily report whose cash difference is above this (LKR) needs a written explanation */
  cashDifferenceLimit: number;
  /** Expenses above this (LKR) need approval; at or below are approved automatically */
  expenseApprovalLimit: number;
  attendanceEditsNeedApproval: boolean;

  // Stock
  defaultReorderLevel: number;
  allowNegativeStock: boolean;

  // Security
  minPasswordLength: number;
  /** 0 = passwords never expire */
  passwordExpiryDays: number;
  maxFailedLogins: number;
  idleTimeoutMinutes: number;

  // Notifications
  emailNotifications: boolean;
  emailSenderName: string;
  /** Play a short chime when the daily "Needs your attention" pop-up opens */
  alertSound: boolean;
}

export type SettingKey = keyof SystemSettings;

/** The signed-in user's own notification choices. */
export interface UserPreferences {
  dailyReportSubmitted: boolean;
  salesToReview: boolean;
  lowStock: boolean;
  largeCashDifference: boolean;
  weeklySummary: boolean;
}

export interface ProfileInput {
  fullName: string;
  email: string;
  phone: string;
}

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}