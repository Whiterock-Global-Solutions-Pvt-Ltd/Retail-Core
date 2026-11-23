/**
 * Sample system settings and per-user notification choices, so the screens run before Django is connected.
 * Replace with GET /api/settings/ and GET /api/me/preferences/.
 *
 * Kept on globalThis so pages and server actions share ONE copy in memory
 * (Next.js can bundle this file twice). Changes reset when the server restarts.
 */
import type { SystemSettings, UserPreferences } from "@/types/settings";
import { DEFAULT_SETTINGS } from "@/lib/settings";

const store = globalThis as typeof globalThis & {
  __retailcoreMockSettings?: SystemSettings;
  __retailcoreMockPreferences?: Record<string, UserPreferences>;
};

export const mockSettings: SystemSettings = (store.__retailcoreMockSettings ??= { ...DEFAULT_SETTINGS });
// Settings added after the server started get their default (filled in place, so every copy shares one object).
for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof SystemSettings)[]) {
  if (mockSettings[key] === undefined) Object.assign(mockSettings, { [key]: DEFAULT_SETTINGS[key] });
}

/** Keyed by user ID. Users without an entry get the defaults. */
export const mockPreferences: Record<string, UserPreferences> = (store.__retailcoreMockPreferences ??= {});