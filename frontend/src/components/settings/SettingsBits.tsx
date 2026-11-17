import { cn } from "@/lib/utils";

export const inputCls =
  "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-gray-50 disabled:text-muted";
export const errorCls = "border-red-400 focus:border-red-500 focus:ring-red-200";

export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-[13px] font-medium text-gray-700", className)}>
      {label}
      {children}
      {error ? (
        <span role="alert" className="text-xs font-normal text-red-700">
          {error}
        </span>
      ) : (
        hint && <span className="text-xs font-normal text-muted">{hint}</span>
      )}
    </label>
  );
}

/** An on/off switch with a label and a short explanation. It's a real checkbox, so keyboards and screen readers work. */
export function Switch({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "col-span-full flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-line px-4 py-3",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <span className="text-sm">
        <span className="block font-medium text-gray-900">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="h-6 w-11 rounded-full bg-gray-300 transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

/** A number box with its unit shown inside on the right, e.g. "5,000 LKR". */
export function NumberInput({
  value,
  onChange,
  unit,
  min,
  max,
  invalid,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  unit: string;
  min: number;
  max: number;
  invalid?: boolean;
  disabled?: boolean;
}) {
  return (
    <span className="relative block">
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        disabled={disabled}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
        aria-invalid={invalid || undefined}
        className={cn(inputCls, "pr-20 text-right tabular-nums", invalid && errorCls)}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">{unit}</span>
    </span>
  );
}