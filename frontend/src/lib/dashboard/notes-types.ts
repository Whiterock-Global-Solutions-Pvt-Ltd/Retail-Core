/** Dashboard note type and rules, safe in the browser. Storage: @/lib/dashboard/notes (server). */

export interface DashboardNote {
  id: string;
  userId: string;
  text: string;
  /** Pinned notes stay at the top */
  pinned: boolean;
  /** ISO date-time */
  updatedAt: string;
}

export const MAX_NOTE_LENGTH = 500;

/** Pinned first, then most recently changed. */
export const sortNotes = (notes: DashboardNote[]) =>
  [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
