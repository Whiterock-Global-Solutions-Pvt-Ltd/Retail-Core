"use server";

/** Add, edit, pin and delete the signed-in user's dashboard notes. Each checks the Dashboard › My notes permissions. */
import { revalidatePath } from "next/cache";
import { mockUser } from "@/lib/mock/data";
import { hasPermission, type Permission } from "@/lib/access";
import { nextId, nowISO } from "@/lib/stock";
import { noteStore } from "@/lib/dashboard/notes";
import { MAX_NOTE_LENGTH } from "@/lib/dashboard/notes-types";

export type NoteResult = { ok: true; id: string } | { ok: false; error: string };
const fail = (error: string): NoteResult => ({ ok: false, error });
const allowed = (p: Permission) => hasPermission(mockUser.permissions, p);

function clean(text: string): string | NoteResult {
  const t = text.trim();
  if (!t) return fail("Write something first.");
  if (t.length > MAX_NOTE_LENGTH) return fail(`Keep notes under ${MAX_NOTE_LENGTH} characters.`);
  return t;
}

/** Only the owner's own notes can be changed. */
const mine = (id: string) => noteStore.find((n) => n.id === id && n.userId === mockUser.id);

export async function addNote(text: string): Promise<NoteResult> {
  if (!allowed("dashboard.notes.add")) return fail("You don't have permission to add notes.");
  const t = clean(text);
  if (typeof t !== "string") return t;
  const id = nextId("NOTE", noteStore.map((n) => n.id), 4);
  noteStore.push({ id, userId: mockUser.id, text: t, pinned: false, updatedAt: nowISO() });
  revalidatePath("/dashboard");
  return { ok: true, id };
}

export async function updateNote(id: string, changes: { text?: string; pinned?: boolean }): Promise<NoteResult> {
  if (!allowed("dashboard.notes.edit")) return fail("You don't have permission to edit notes.");
  const note = mine(id);
  if (!note) return fail("This note no longer exists.");
  if (changes.text !== undefined) {
    const t = clean(changes.text);
    if (typeof t !== "string") return t;
    note.text = t;
  }
  if (changes.pinned !== undefined) note.pinned = changes.pinned;
  note.updatedAt = nowISO();
  revalidatePath("/dashboard");
  return { ok: true, id };
}

export async function deleteNote(id: string): Promise<NoteResult> {
  if (!allowed("dashboard.notes.delete")) return fail("You don't have permission to delete notes.");
  const i = noteStore.findIndex((n) => n.id === id && n.userId === mockUser.id);
  if (i < 0) return fail("This note no longer exists.");
  noteStore.splice(i, 1);
  revalidatePath("/dashboard");
  return { ok: true, id };
}
