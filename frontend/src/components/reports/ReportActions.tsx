"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { deleteReport, reviewReport } from "@/lib/reports/actions";
import type { ReportStatus } from "@/types/index";

/**
 * Delete with a confirm step. Only drafts can be deleted.
 * - variant "icon": the small red bin used in the table
 * - variant "button": a full button, used on the report page
 */
export function DeleteReportButton({
  id,
  status,
  variant = "icon",
  redirectTo,
}: {
  id: string;
  status: ReportStatus;
  variant?: "icon" | "button";
  redirectTo?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const locked = status !== "Draft";
  const title = locked ? "Only draft reports can be deleted" : `Delete ${id}`;

  const handleClick = () => {
    if (locked) return;
    if (!window.confirm(`Delete draft report ${id}?`)) return;
    startTransition(async () => {
      const result = await deleteReport(id);
      if (!result.ok) {
        window.alert(result.error);
        return;
      }
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  };

  if (variant === "button") {
    return (
      <Button variant="secondary" onClick={handleClick} disabled={locked || pending} title={title}>
        <span className="text-red-700">{pending ? "Deleting…" : "Delete"}</span>
      </Button>
    );
  }

  return (
    <button
      type="button"
      aria-label={title}
      title={title}
      onClick={handleClick}
      disabled={locked || pending}
      className="ml-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
      </svg>
    </button>
  );
}

/** The manager's review box on a submitted report: comment, then approve or reject. */
export function ReviewPanel({ id }: { id: string }) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const decide = (decision: "Reviewed" | "Rejected") => {
    if (decision === "Rejected" && !comment.trim()) {
      setError("Add a comment saying what needs fixing.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await reviewReport(id, decision, comment);
      if (!result.ok) return setError(result.error);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
        Manager comments
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Required when rejecting"
          className="resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
      </label>
      {error && (
        <p role="alert" className="m-0 text-[13px] text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <Button disabled={pending} onClick={() => decide("Reviewed")}>
          {pending ? "Saving…" : "Mark as reviewed"}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={() => decide("Rejected")}>
          <span className="text-red-700">Reject</span>
        </Button>
      </div>
    </div>
  );
}