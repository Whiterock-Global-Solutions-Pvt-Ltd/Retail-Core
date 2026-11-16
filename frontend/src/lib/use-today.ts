"use client";

import { useSyncExternalStore } from "react";
import { todayISO } from "@/lib/mock-data";

const subscribe = () => () => {};

/**
 * Today's date (YYYY-MM-DD, user's local time zone), read only in the browser.
 * Returns `null` during prerender/SSR and the first hydration pass, so the
 * current time is never baked into the static shell or mismatched across time zones.
 */
export function useToday(): string | null {
  return useSyncExternalStore(subscribe, todayISO, () => null);
}
