/**
 * Read functions for Settings and Profile. Used by server components (pages).
 * They read the in-memory mock data today; swap the bodies for Django API calls later.
 */
import type { SystemSettings, UserPreferences } from "@/types/settings";
import type { AppUser } from "@/types/users";
import { connection } from "next/server";
import { mockPreferences, mockSettings } from "@/lib/mock-settings";
import { mockUsers } from "@/lib/mock-users";
import { mockUser } from "@/lib/mock-data";
import { DEFAULT_PREFERENCES } from "@/lib/settings";

export async function getSettings(): Promise<SystemSettings> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/settings/
  return { ...mockSettings };
}

/** The signed-in user's full account. Replace mockUser with the user from your auth session. */
export async function getCurrentUser(): Promise<AppUser | null> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/me/
  return mockUsers.find((u) => u.id === mockUser.id) ?? null;
}

export async function getPreferences(userId: string): Promise<UserPreferences> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/me/preferences/
  return { ...DEFAULT_PREFERENCES, ...mockPreferences[userId] };
}