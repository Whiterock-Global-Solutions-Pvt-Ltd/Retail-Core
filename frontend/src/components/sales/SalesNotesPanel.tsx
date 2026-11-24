"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, MessageSquare, PencilLine } from "lucide-react";
import { Alert, Button, Card, CardHeader, StatusBadge } from "@/components";
import { addSalesNote, reviewSalesRecord } from "@/lib/sales/actions";
import { reviewOf } from "@/lib/sales";
import { cn } from "@/lib/utils";
import type { SalesNote, SalesRecord } from "@/types";

export interface MentionPerson {
  id: string;
  name: string;
  role: string;
}

const MAX_LENGTH = 1000;
const MAX_SUGGESTIONS = 6;

const formatAt = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

/** The "@partial" word right before the cursor, or null when the cursor isn't in one. */
function mentionQuery(text: string, cursor: number): { start: number; query: string } | null {
  const before = text.slice(0, cursor);
  const match = /(^|\s)@([^\s@]*)$/.exec(before);
  if (!match) return null;
  return { start: cursor - match[2].length - 1, query: match[2] };
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Shows "@Full Name" in bold brand colour for each person mentioned in the note. */
function NoteText({ note, people }: { note: SalesNote; people: MentionPerson[] }) {
  const names = note.mentions
    .map((id) => people.find((p) => p.id === id)?.name)
    .filter((n): n is string => Boolean(n))
    .sort((a, b) => b.length - a.length);
  if (names.length === 0) return <>{note.text}</>;

  const parts = note.text.split(new RegExp(`(@(?:${names.map(escapeRegExp).join("|")}))`, "g"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-brand">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

function NoteIcon({ note }: { note: SalesNote }) {
  const common = "mt-0.5 h-4 w-4 shrink-0";
  if (note.kind === "change") return <PencilLine aria-hidden className={cn(common, "text-amber-600")} />;
  if (note.kind === "review") {
    return /needs attention/i.test(note.text) ? (
      <AlertTriangle aria-hidden className={cn(common, "text-red-600")} />
    ) : (
      <CheckCircle2 aria-hidden className={cn(common, "text-green-600")} />
    );
  }
  return <MessageSquare aria-hidden className={cn(common, "text-muted")} />;
}

export function SalesNotesPanel({
  record,
  people,
  canReview,
}: {
  record: SalesRecord;
  people: MentionPerson[];
  canReview: boolean;
}) {
  const router = useRouter();
  const listId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [text, setText] = useState("");
  const [picked, setPicked] = useState<MentionPerson[]>([]);
  const [query, setQuery] = useState<{ start: number; query: string } | null>(null);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState<null | "note" | "Reviewed" | "Needs attention">(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const review = reviewOf(record);
  const thread = record.thread ?? [];
  const showReview = canReview && record.status === "Saved";

  const suggestions = useMemo(() => {
    if (!query) return [];
    const q = query.query.toLowerCase();
    return people
      .filter((p) => p.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)) || p.name.toLowerCase().startsWith(q))
      .slice(0, MAX_SUGGESTIONS);
  }, [people, query]);
  const open = suggestions.length > 0;

  /** Only people whose "@Full Name" is still in the text get notified. */
  const mentioned = useMemo(() => picked.filter((p) => text.includes(`@${p.name}`)), [picked, text]);

  const syncQuery = (value: string, cursor: number) => {
    setQuery(mentionQuery(value, cursor));
    setActive(0);
  };

  const pick = (person: MentionPerson) => {
    if (!query) return;
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? text.length;
    const insert = `@${person.name} `;
    const next = (text.slice(0, query.start) + insert + text.slice(cursor)).slice(0, MAX_LENGTH);
    const caret = Math.min(query.start + insert.length, next.length);
    setText(next);
    setPicked((ps) => (ps.some((p) => p.id === person.id) ? ps : [...ps, person]));
    setQuery(null);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      pick(suggestions[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setQuery(null);
    }
  };

  const run = async (kind: NonNullable<typeof busy>) => {
    setBusy(kind);
    setError(null);
    setSuccess(null);
    const ids = mentioned.map((p) => p.id);
    const result =
      kind === "note" ? await addSalesNote(record.id, text, ids) : await reviewSalesRecord(record.id, kind, text, ids);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSuccess(
      kind === "note" ? "Note added." : kind === "Reviewed" ? "Marked as reviewed." : "Marked as needs attention.",
    );
    setText("");
    setPicked([]);
    setQuery(null);
    router.refresh();
  };

  return (
    <Card>
      <CardHeader title="Review & notes" description="Notes, reviews and changes, oldest first. Type @ to mention someone." />

      {record.status === "Saved" && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-line bg-gray-50 px-3.5 py-2.5 text-[13px]">
          <StatusBadge status={review} />
          <span className="text-muted">
            {record.reviewedBy
              ? `by ${record.reviewedBy}${record.reviewedAt ? ` · ${formatAt(record.reviewedAt)}` : ""}`
              : "Waiting for a manager to check it"}
          </span>
        </div>
      )}

      {thread.length === 0 ? (
        <p className="m-0 text-[13px] text-muted">No notes yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0 text-[13px]">
          {thread.map((n) => (
            <li key={n.id} className="flex gap-2.5">
              <NoteIcon note={n} />
              <div className="min-w-0">
                <p className="m-0 text-xs text-muted">
                  <span className="font-semibold text-gray-900">{n.by}</span> · {formatAt(n.at)}
                </p>
                <p className="m-0 mt-0.5 whitespace-pre-wrap break-words">
                  <NoteText note={n} people={people} />
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && <Alert tone="danger">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${listId}-text`} className="text-xs font-medium text-muted">
          Add a note
        </label>
        <div className="relative">
          <textarea
            id={`${listId}-text`}
            ref={textareaRef}
            value={text}
            maxLength={MAX_LENGTH}
            rows={3}
            placeholder="Write a note… Type @ to mention someone."
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={`${listId}-list`}
            aria-activedescendant={open ? `${listId}-opt-${active}` : undefined}
            onChange={(e) => {
              setText(e.target.value);
              syncQuery(e.target.value, e.target.selectionStart);
            }}
            onSelect={(e) => {
              const el = e.currentTarget;
              const q = mentionQuery(el.value, el.selectionStart);
              if (q?.start !== query?.start || q?.query !== query?.query) syncQuery(el.value, el.selectionStart);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => setQuery(null)}
            className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-brand focus:outline-none"
          />
          <ul
            id={`${listId}-list`}
            role="listbox"
            aria-label="People to mention"
            hidden={!open}
            className="absolute left-0 right-0 top-full z-20 m-0 mt-1 max-w-sm list-none overflow-hidden rounded-xl border border-line/70 bg-surface p-1 shadow-card-hover"
          >
            {suggestions.map((p, i) => (
              <li
                key={p.id}
                id={`${listId}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(p);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 py-2 text-sm",
                  i === active ? "bg-gray-100" : "",
                )}
              >
                <span className="font-medium">{p.name}</span>
                <span className="text-xs text-muted">{p.role}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted">
          <span>{mentioned.length > 0 ? `Notifies: ${mentioned.map((p) => p.name).join(", ")}` : " "}</span>
          <span>
            {text.length} / {MAX_LENGTH}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2.5">
        {showReview && (
          <>
            <Button
              variant="secondary"
              icon={<AlertTriangle aria-hidden className="h-4 w-4 text-red-600" />}
              disabled={busy !== null}
              onClick={() => run("Needs attention")}
            >
              {busy === "Needs attention" ? "Saving…" : "Needs attention"}
            </Button>
            <Button
              variant="secondary"
              icon={<CheckCircle2 aria-hidden className="h-4 w-4 text-green-600" />}
              disabled={busy !== null || review === "Reviewed"}
              onClick={() => run("Reviewed")}
            >
              {busy === "Reviewed" ? "Saving…" : review === "Reviewed" ? "Reviewed" : "Mark as reviewed"}
            </Button>
          </>
        )}
        <Button disabled={busy !== null || !text.trim()} onClick={() => run("note")}>
          {busy === "note" ? "Adding…" : "Add note"}
        </Button>
      </div>
    </Card>
  );
}
