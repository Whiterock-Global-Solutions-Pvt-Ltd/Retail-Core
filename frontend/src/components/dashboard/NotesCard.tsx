"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Pencil, Pin, PinOff, Plus, Trash2, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/dashboard/DashboardParts";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/utils/dates";
import {
  addNote,
  deleteNote,
  updateNote,
  type NoteResult,
} from "@/lib/dashboard/note-actions";
import {
  MAX_NOTE_LENGTH,
  sortNotes,
  type DashboardNote,
} from "@/lib/dashboard/notes-types";

const iconBtn =
  "grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-gray-100 hover:text-ink disabled:opacity-40";

/** The popup: adding a new note, or editing one */
type Popup =
  { mode: "add"; text: string } | { mode: "edit"; id: string; text: string };

/**
 * The signed-in user's own notes. "Add note" and the pencil open a small box under the button to write in;
 * notes can also be pinned or deleted. Buttons follow Dashboard › My notes permissions.
 */
export function NotesCard({ initialNotes }: { initialNotes: DashboardNote[] }) {
  const router = useRouter();
  const allowed = useApp().access("dashboard.notes");
  const [notes, setNotes] = useState(initialNotes);
  // Fresh notes from the server (after a save) replace the local copy
  const [lastInitial, setLastInitial] = useState(initialNotes);
  if (lastInitial !== initialNotes) {
    setLastInitial(initialNotes);
    setNotes(initialNotes);
  }
  const [popup, setPopup] = useState<Popup | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const boxRef = useRef<HTMLFormElement>(null);

  // Close the writing box on a click outside it or on Esc
  useEffect(() => {
    if (!popup) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node))
        setPopup(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPopup(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [popup]);

  // Show the change straight away, then save; on failure put the old list back
  function run(optimistic: DashboardNote[], action: () => Promise<NoteResult>) {
    const before = notes;
    setError("");
    setNotes(sortNotes(optimistic));
    start(async () => {
      const result = await action();
      if (!result.ok) {
        setNotes(before);
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function save(e?: FormEvent) {
    e?.preventDefault();
    if (!popup) return;
    const text = popup.text.trim();
    if (!text) return;
    if (popup.mode === "add") {
      const temp: DashboardNote = {
        id: `new-${Date.now()}`,
        userId: "",
        text,
        pinned: false,
        updatedAt: new Date().toISOString(),
      };
      run([temp, ...notes], () => addNote(text));
    } else {
      const { id } = popup;
      run(
        notes.map((n) => (n.id === id ? { ...n, text } : n)),
        () => updateNote(id, { text }),
      );
    }
    setPopup(null);
  }

  return (
    // The card draws its own panel so "Add note" can sit in the title row
    <div className="relative flex h-full min-h-0 flex-col">
      <Panel
        title="My notes"
        subtitle={`${notes.length} note${notes.length === 1 ? "" : "s"} · only you can see them`}
        className="h-full"
        action={
          allowed.add && (
            <Button
              size="sm"
              icon={<Plus className="size-4" aria-hidden="true" />}
              aria-expanded={popup?.mode === "add"}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() =>
                setPopup(
                  popup?.mode === "add" ? null : { mode: "add", text: "" },
                )
              }
            >
              Add note
            </Button>
          )
        }
      >
        <div className="flex flex-col gap-3">
          {error && (
            <p
              role="alert"
              className="m-0 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700"
            >
              {error}
            </p>
          )}

          {notes.length === 0 ? (
            <p className="m-0 text-[13px] text-muted">No notes yet.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {notes.map((n) => (
                <li
                  key={n.id}
                  className={cn(
                    "rounded-lg border px-3 py-2",
                    n.pinned
                      ? "border-amber-200 bg-amber-50/60"
                      : "border-line bg-surface",
                  )}
                >
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="m-0 whitespace-pre-wrap break-words text-[13px] text-ink">
                        {n.text}
                      </p>
                      <p className="m-0 mt-1 text-[11px] text-muted">
                        {n.pinned && "Pinned · "}
                        {n.id.startsWith("new-")
                          ? "Saving…"
                          : formatDateTime(n.updatedAt)}
                      </p>
                    </div>
                    {allowed.edit && (
                      <>
                        <button
                          type="button"
                          className={iconBtn}
                          disabled={pending}
                          onClick={() =>
                            run(
                              notes.map((x) =>
                                x.id === n.id ? { ...x, pinned: !x.pinned } : x,
                              ),
                              () => updateNote(n.id, { pinned: !n.pinned }),
                            )
                          }
                          aria-label={n.pinned ? "Unpin note" : "Pin note"}
                          title={n.pinned ? "Unpin" : "Pin to top"}
                        >
                          {n.pinned ? (
                            <PinOff className="size-3.5" />
                          ) : (
                            <Pin className="size-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          className={iconBtn}
                          disabled={n.id.startsWith("new-")}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={() =>
                            setPopup({ mode: "edit", id: n.id, text: n.text })
                          }
                          aria-label="Edit note"
                          title="Edit"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                      </>
                    )}
                    {allowed.delete && (
                      <button
                        type="button"
                        className={cn(iconBtn, "hover:text-red-700")}
                        disabled={pending}
                        onClick={() => {
                          if (window.confirm("Delete this note?"))
                            run(
                              notes.filter((x) => x.id !== n.id),
                              () => deleteNote(n.id),
                            );
                        }}
                        aria-label="Delete note"
                        title="Delete"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>

      {/* Small writing box under the title row, across the card (for adding or editing) */}
      {popup && (
        <form
          ref={boxRef}
          onSubmit={save}
          aria-label={popup.mode === "edit" ? "Edit note" : "Add note"}
          className="absolute inset-x-3 top-12 z-20 flex flex-col gap-2 rounded-xl border border-line bg-surface p-3 shadow-xl animate-fade-in"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold">
              {popup.mode === "edit" ? "Edit note" : "New note"}
            </span>
            <button
              type="button"
              className={iconBtn}
              onClick={() => setPopup(null)}
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </div>
          <textarea
            value={popup.text}
            onChange={(e) => setPopup({ ...popup, text: e.target.value })}
            onKeyDown={(e) => {
              // Ctrl/Cmd + Enter saves
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(e);
            }}
            maxLength={MAX_NOTE_LENGTH}
            rows={4}
            autoFocus
            placeholder="Write a note…"
            aria-label="Note"
            className="w-full resize-none rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted">
              {popup.text.length} / {MAX_NOTE_LENGTH} · Ctrl + Enter
            </span>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPopup(null)}
              >
                Cancel
              </Button>
              <Button size="sm" type="submit" disabled={!popup.text.trim()}>
                {popup.mode === "edit" ? "Save" : "Add"}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
