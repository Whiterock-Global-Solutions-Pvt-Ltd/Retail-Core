/**
 * "My notes" on the dashboard: short private notes for the signed-in user.
 * Kept in memory on globalThis until the Django API exists (GET/POST/PATCH/DELETE /api/my-notes/).
 */
import { connection } from "next/server";
import { mockUser } from "@/lib/mock/data";

import { sortNotes, type DashboardNote } from "@/lib/dashboard/notes-types";
export { MAX_NOTE_LENGTH, sortNotes, type DashboardNote } from "@/lib/dashboard/notes-types";

const holder = globalThis as typeof globalThis & { __retailcoreNotes?: DashboardNote[] };

/** The shared in-memory list. Restarting the dev server resets it to the samples. */
export const noteStore: DashboardNote[] = (holder.__retailcoreNotes ??= [
  { id: "NOTE-0001", userId: "USR-001", text: "Call Kandy Municipal Council about the trade licence renewal before 31 Dec.", pinned: true, updatedAt: "2026-11-24T09:15:00+05:30" },
  { id: "NOTE-0002", userId: "USR-001", text: "Ask Nimal for the chiller repair quote.", pinned: false, updatedAt: "2026-11-24T11:40:00+05:30" },
  { id: "NOTE-0003", userId: "USR-001", text: "December promotions: check stock of beverages first.", pinned: false, updatedAt: "2026-11-22T16:05:00+05:30" },
]);

// Django: GET /api/my-notes/
export async function getMyNotes(): Promise<DashboardNote[]> {
  await connection();
  return sortNotes(noteStore.filter((n) => n.userId === mockUser.id));
}
