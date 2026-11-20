/**
 * Small date helpers that work on "yyyy-mm-dd" strings.
 * They use UTC internally so the result is the same on the server and in the browser.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);

/** addDays("2026-11-30", 1) → "2026-12-01" */
export function addDays(date: string, days: number): string {
  const d = toDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday */
export function dayOfWeek(date: string): number {
  return toDate(date).getUTCDay();
}

/** The Monday of that date's week. */
export function mondayOf(date: string): string {
  const dow = dayOfWeek(date);
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}

/** Days from start to end, counting both. ("2026-11-24", "2026-11-28") → 5 */
export function daysInclusive(start: string, end: string): number {
  return Math.round((toDate(end).getTime() - toDate(start).getTime()) / 86_400_000) + 1;
}

/** "2026-11-17" → "Tue 17 Nov" */
export function formatDay(date: string): string {
  const [, m, d] = date.split("-");
  return `${DAYS[dayOfWeek(date)]} ${Number(d)} ${MONTHS[Number(m) - 1]}`;
}

/** "2026-11" → "Nov 2026" */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Today as "yyyy-mm-dd" in the user's own time zone. */
export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Current local date-time "yyyy-mm-ddTHH:mm:00" (no time zone), for audit entries made in the browser. */
export function nowLocal(): string {
  const d = new Date();
  return `${todayLocal()}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:00`;
}

/** "2026-11-17T09:05:00+05:30" → "Tue 17 Nov, 09:05" (uses the time as written, no time zone conversion) */
export function formatDateTime(value: string): string {
  return `${formatDay(value.slice(0, 10))}, ${value.slice(11, 16)}`;
}