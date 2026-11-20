"use client";

import { useSyncExternalStore } from "react";
import { todayLocal } from "@/lib/utils/dates";

const noSubscribe = () => () => {};
const serverToday = () => "";

/**
 * Today's date ("yyyy-mm-dd") for client components.
 * It is "" while rendering on the server (the server doesn't know the user's
 * time zone), then the real date in the browser. This avoids hydration errors.
 */
export function useToday(): string {
  return useSyncExternalStore(noSubscribe, todayLocal, serverToday);
}