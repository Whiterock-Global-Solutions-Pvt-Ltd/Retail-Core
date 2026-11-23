"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";

const control =
  "h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-gray-400 disabled:bg-gray-50 disabled:text-muted read-only:bg-gray-50 read-only:text-muted aria-[invalid=true]:border-red-500";

interface FieldShellProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  /** Span the full width of a FormSection grid. */
  full?: boolean;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}

/** Label + control + hint/error. All field components below use it. */
function FieldShell({ label, required, hint, error, full, children }: FieldShellProps) {
  const id = useId();
  const hintId = hint || error ? `${id}-desc` : undefined;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", full && "col-span-full")}>
      <label htmlFor={id} className="text-[13px] font-medium text-ink-2">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children(id, hintId)}
      {(error || hint) && (
        <p id={hintId} className={cn("text-xs", error ? "text-red-700" : "text-muted")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

type Common = { label: string; hint?: string; error?: string; full?: boolean };

export function TextField({ label, hint, error, full, className, required, ...props }: Common & ComponentProps<"input">) {
  return (
    <FieldShell label={label} hint={hint} error={error} full={full} required={required}>
      {(id, d) => (
        <input
          id={id}
          aria-describedby={d}
          aria-invalid={error ? true : undefined}
          required={required}
          className={cn(control, props.type === "number" && "text-right", className)}
          {...props}
        />
      )}
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  full,
  options,
  placeholder,
  className,
  required,
  ...props
}: Common & ComponentProps<"select"> & { options: (string | { value: string; label: string })[]; placeholder?: string }) {
  return (
    <FieldShell label={label} hint={hint} error={error} full={full} required={required}>
      {(id, d) => (
        <select id={id} aria-describedby={d} aria-invalid={error ? true : undefined} required={required} className={cn(control, className)} {...props}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const opt = typeof o === "string" ? { value: o, label: o } : o;
            return (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            );
          })}
        </select>
      )}
    </FieldShell>
  );
}

export function TextAreaField({ label, hint, error, full = true, className, required, rows = 3, ...props }: Common & ComponentProps<"textarea">) {
  return (
    <FieldShell label={label} hint={hint} error={error} full={full} required={required}>
      {(id, d) => (
        <textarea
          id={id}
          rows={rows}
          aria-describedby={d}
          required={required}
          className={cn("w-full resize-y rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-sm text-ink", className)}
          {...props}
        />
      )}
    </FieldShell>
  );
}

/** Auto-calculated value (Total sales, Cash difference…). Read-only by design. */
export function CalculatedField({
  label,
  value,
  tone = "brand",
  hint,
  full,
}: {
  label: string;
  value: ReactNode;
  tone?: "brand" | "danger" | "success";
  hint?: string;
  full?: boolean;
}) {
  const bg = { brand: "bg-brand-soft text-ink", danger: "bg-red-50 text-red-700", success: "bg-green-50 text-green-700" }[tone];
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", full && "col-span-full")}>
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      <output className={cn("flex h-11 items-center rounded-lg px-3 text-base font-bold tabular-nums", bg)}>{value}</output>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}

/** Drag-and-drop style upload box. Shows the chosen file names. */
export function FileUploadField({
  label,
  accept,
  multiple,
  hint = "Image, PDF or Excel · up to 10 MB",
  full = true,
  showNames = true,
  onFiles,
}: {
  label: string;
  accept?: string;
  multiple?: boolean;
  hint?: string;
  full?: boolean;
  /** Set false when the parent renders its own list of chosen files. */
  showNames?: boolean;
  onFiles?: (files: File[]) => void;
}) {
  const id = useId();
  const [names, setNames] = useState<string[]>([]);
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", full && "col-span-full")}>
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      <label
        htmlFor={id}
        className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-line-strong bg-gray-50 p-6 text-center hover:border-brand"
      >
        <Upload className="size-6 text-muted" aria-hidden="true" />
        <span className="text-sm font-semibold text-brand">Click to upload</span>
        <span className="text-xs text-muted">{hint}</span>
        {showNames && names.length > 0 && <span className="mt-1 text-xs font-medium text-ink">{names.join(", ")}</span>}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          setNames(files.map((f) => f.name));
          onFiles?.(files);
          // Clear so the same file can be picked again after being removed.
          if (!showNames) e.target.value = "";
        }}
      />
    </div>
  );
}

/** Pill-style multi-select, e.g. Working days or Applicable shops. */
export function CheckboxChips({
  label,
  options,
  value,
  onChange,
  full = true,
}: {
  label: string;
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  full?: boolean;
}) {
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-2", full && "col-span-full")}>
      <legend className="mb-2 text-[13px] font-medium text-ink-2">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <label
              key={o}
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px]",
                on ? "border-brand bg-brand-soft font-medium text-ink" : "border-line-strong bg-surface text-ink-2",
              )}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={() => onChange(on ? value.filter((v) => v !== o) : [...value, o])}
                className="accent-brand"
              />
              {o}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Checkbox({ label, ...props }: { label: ReactNode } & Omit<ComponentProps<"input">, "type">) {
  return (
    <label className="flex items-start gap-2.5 text-sm text-ink-2">
      <input type="checkbox" className="mt-0.5 size-4 accent-brand" {...props} />
      <span>{label}</span>
    </label>
  );
}
