import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonClasses } from "@/components/ui/Button";

/** A titled card whose fields sit in a responsive grid. */
export function FormSection({
  title,
  description,
  children,
  columns = "auto",
  fill = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  /** "auto" fits as many 220px columns as possible; a number fixes the count from md up. */
  columns?: "auto" | 1 | 2 | 3;
  /** From lg up, grow to fill the leftover height of a column (so side-by-side columns end level). */
  fill?: boolean;
}) {
  const grid =
    columns === "auto"
      ? "grid-cols-[repeat(auto-fit,minmax(220px,1fr))]"
      : { 1: "grid-cols-1", 2: "grid-cols-1 md:grid-cols-2", 3: "grid-cols-1 md:grid-cols-3" }[columns];
  return (
    <fieldset data-form-section className={cn("min-w-0 rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in p-5", fill && "lg:flex lg:flex-1 lg:flex-col")}>
      {/* Floated so the title sits inside the card, not on its top border */}
      <legend className="float-left w-full p-0 text-base font-semibold leading-6">{title}</legend>
      {description && <p className="clear-both m-0 mt-0.5 text-[13px] text-muted">{description}</p>}
      <div data-form-grid className={cn("clear-both mt-4 grid gap-4", grid, fill && "lg:flex-1")}>{children}</div>
    </fieldset>
  );
}

/** Cancel / Save as draft / Submit row at the bottom of a form. */
export function FormActions({
  cancelHref,
  onCancel,
  submitLabel = "Save",
  draftLabel,
  onDraft,
  submitting,
}: {
  /** Page to go back to on Cancel. */
  cancelHref?: string;
  /** Run on Cancel instead of navigating (e.g. a form shown in a drawer). Wins over `cancelHref`. */
  onCancel?: () => void;
  submitLabel?: string;
  draftLabel?: string;
  onDraft?: () => void;
  submitting?: boolean;
}) {
  return (
    <div className="flex flex-wrap justify-end gap-2.5">
      {onCancel ? (
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      ) : (
        <Link href={cancelHref ?? "/"} className={buttonClasses("ghost")}>
          Cancel
        </Link>
      )}
      {draftLabel && (
        <Button variant="secondary" onClick={onDraft}>
          {draftLabel}
        </Button>
      )}
      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving…" : submitLabel}
      </Button>
    </div>
  );
}
