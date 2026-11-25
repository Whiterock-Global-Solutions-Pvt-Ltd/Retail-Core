/** Calendar card types and labels, safe in the browser. Events are built in @/lib/dashboard/calendar (server). */

export type CalendarKind = "holiday" | "leave" | "licence" | "waste" | "promotion" | "payment";

export interface CalendarEvent {
  id: string;
  /** yyyy-mm-dd */
  date: string;
  kind: CalendarKind;
  title: string;
  detail: string;
  href: string;
}

/** Legend label for each kind (the colours live in the calendar card). */
export const CALENDAR_KINDS: Record<CalendarKind, string> = {
  holiday: "Company holiday",
  leave: "Leave",
  licence: "Licence expiry",
  waste: "Waste pick-up",
  promotion: "Promotion",
  payment: "Payment due",
};
