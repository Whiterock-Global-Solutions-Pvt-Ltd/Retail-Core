"use client";

import { Search } from "lucide-react";
import type { ReactNode } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterDef {
  name: string;
  label: string;
  options: FilterOption[];
}

interface FilterBarProps {
  filters?: FilterDef[];
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
  onClear?: () => void;
  /** Placeholder text; omit to hide the search box. */
  searchPlaceholder?: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  /** Extra controls, e.g. a date input. */
  children?: ReactNode;
  /** Buttons at the right end of the row, e.g. "Add new shop". */
  actions?: ReactNode;
}

/** The row of search + dropdown filters used on every list page. */
export function FilterBar({
  filters = [],
  values,
  onChange,
  onClear,
  searchPlaceholder,
  search = "",
  onSearchChange,
  children,
  actions,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
      {searchPlaceholder && (
        // Search takes the most room; everything wraps onto more rows only when the screen is too narrow
        <label className="flex min-w-0 flex-[2_1_12rem] flex-col gap-1 text-xs font-medium text-muted">
          Search
          <span className="flex h-10 items-center gap-2 rounded-lg border border-line-strong bg-surface px-3">
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
            />
          </span>
        </label>
      )}

      {filters.map((f) => (
        <label key={f.name} className="flex min-w-0 max-w-64 flex-[1_1_8rem] flex-col gap-1 text-xs font-medium text-muted">
          {f.label}
          <select
            value={values[f.name] ?? ""}
            onChange={(e) => onChange(f.name, e.target.value)}
            className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
          >
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}

      {children}

      {onClear && (
        <button type="button" onClick={onClear} className="h-10 shrink-0 whitespace-nowrap px-3 text-sm font-medium text-brand hover:text-brand-hover">
          Clear filters
        </button>
      )}
      {actions && <div className="ml-auto flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}
