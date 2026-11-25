"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { addDays, formatDay } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
import { CALENDAR_KINDS, type CalendarEvent, type CalendarKind } from "@/lib/dashboard/calendar-types";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** One colour per kind of event (dot in the grid, bar in the list). */
const KIND_COLOUR: Record<CalendarKind, string> = {
  holiday: "bg-rose-600",
  leave: "bg-blue-500",
  licence: "bg-red-500",
  waste: "bg-green-600",
  promotion: "bg-purple-500",
  payment: "bg-amber-500",
};

const pad = (n: number) => String(n).padStart(2, "0");
const monthKey = (y: number, m: number) => `${y}-${pad(m + 1)}`;

/** The 6×7 grid of dates for a month, Monday first, including the days of the months either side. */
function monthGrid(year: number, month: number): string[] {
  const first = `${year}-${pad(month + 1)}-01`;
  const weekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7; // Monday = 0
  const start = addDays(first, -weekday);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/**
 * Month calendar for the dashboard: leave, licence expiries, waste pick-ups, promotions and payments due.
 * Click a day to list what's on it. Today is worked out in the browser.
 */
export function CalendarCard({ events }: { events: CalendarEvent[] }) {
  const today = useToday();
  const [view, setView] = useState<{ y: number; m: number } | null>(null);
  const [picked, setPicked] = useState("");

  // Until the browser has given us today, show nothing date-dependent (avoids a hydration mismatch)
  if (!today) return <div className="h-72" aria-hidden="true" />;

  const year = view?.y ?? Number(today.slice(0, 4));
  const month = view?.m ?? Number(today.slice(5, 7)) - 1;
  const selected = picked || today;
  const days = monthGrid(year, month);
  const byDay = new Map<string, CalendarEvent[]>();
  for (const e of events) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);

  const move = (delta: number) => {
    const d = new Date(Date.UTC(year, month + delta, 1));
    setView({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  };
  const dayEvents = byDay.get(selected) ?? [];
  // When the picked day is empty, show what's coming next
  const upcoming = dayEvents.length ? [] : events.filter((e) => e.date > selected).slice(0, 4);
  const kindsShown = [...new Set(events.filter((e) => e.date.startsWith(monthKey(year, month))).map((e) => e.kind))];

  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
      {/* Month grid */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-gray-100 hover:text-ink">
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setView(null);
              setPicked("");
            }}
            className="text-sm font-semibold hover:text-brand"
            title="Back to today"
          >
            {MONTHS[month]} {year}
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next month" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-gray-100 hover:text-ink">
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-muted">
          {WEEKDAYS.map((d) => (
            <span key={d} className="py-1">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-0.5">
          {days.map((d) => {
            const inMonth = d.startsWith(monthKey(year, month));
            const list = byDay.get(d) ?? [];
            const kinds = [...new Set(list.map((e) => e.kind))].slice(0, 3);
            const isSel = d === selected;
            const isToday = d === today;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setPicked(d)}
                aria-pressed={isSel}
                aria-label={`${formatDay(d)}${list.length ? `, ${list.length} item${list.length === 1 ? "" : "s"}` : ""}`}
                className={cn(
                  "flex h-10 flex-col items-center justify-center gap-0.5 rounded-lg text-[13px] tabular-nums",
                  isSel ? "bg-brand text-white" : isToday ? "bg-brand-soft font-semibold text-ink" : "hover:bg-gray-100",
                  !inMonth && !isSel && "text-gray-300",
                )}
              >
                {Number(d.slice(8))}
                <span className="flex h-1.5 gap-0.5">
                  {kinds.map((k) => (
                    <span key={k} className={cn("size-1.5 rounded-full", isSel ? "bg-white" : KIND_COLOUR[k])} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        {kindsShown.length > 0 && (
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-[11px] text-muted">
            {kindsShown.map((k) => (
              <li key={k} className="flex items-center gap-1">
                <span className={cn("size-2 rounded-full", KIND_COLOUR[k])} aria-hidden="true" />
                {CALENDAR_KINDS[k]}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* What's on the selected day */}
      <div className="min-w-0">
        <p className="m-0 mb-2 text-[13px] font-semibold">
          {selected === today ? "Today" : formatDay(selected)}
          <span className="ml-1.5 font-normal text-muted">
            · {dayEvents.length ? `${dayEvents.length} item${dayEvents.length === 1 ? "" : "s"}` : "nothing on"}
          </span>
        </p>
        <EventList events={dayEvents} />
        {upcoming.length > 0 && (
          <>
            <p className="m-0 mb-2 mt-3 text-xs font-semibold uppercase tracking-wide text-muted">Coming up</p>
            <EventList events={upcoming} showDate />
          </>
        )}
        {!events.length && <p className="m-0 text-[13px] text-muted">No dated items in the modules you can see.</p>}
      </div>
    </div>
  );
}

function EventList({ events, showDate }: { events: CalendarEvent[]; showDate?: boolean }) {
  if (!events.length) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {events.map((e) => (
        <li key={e.id}>
          <Link href={e.href} className="flex gap-2.5 rounded-lg px-2 py-1.5 text-[13px] no-underline hover:bg-gray-50">
            <span className={cn("mt-0.5 w-1 shrink-0 self-stretch rounded-full", KIND_COLOUR[e.kind])} aria-hidden="true" />
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink">{e.title}</span>
              <span className="block truncate text-xs text-muted">
                {showDate && `${formatDay(e.date)} · `}
                {CALENDAR_KINDS[e.kind]} · {e.detail}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
