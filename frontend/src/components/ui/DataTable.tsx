import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface Column<T> {
  /** Unique key for the column. */
  key: string;
  header: string;
  /** How to render the cell. Defaults to row[key]. */
  cell?: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
  /** Hide the whole column (header and cells) on screens narrower than this, to avoid sideways scrolling. */
  hideBelow?: "md" | "lg" | "xl" | "2xl";
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Buttons at the end of each row (view / edit / delete). */
  actions?: (row: T) => ReactNode;
  /** Filter bar or title shown above the table, inside the card. */
  toolbar?: ReactNode;
  /** Pagination or a note shown under the table. */
  footer?: ReactNode;
  emptyMessage?: string;
  /** Table min width before it scrolls sideways. */
  minWidth?: number;
}

const alignClass = { left: "text-left", right: "text-right", center: "text-center" };
// Full class names so Tailwind keeps them
const hideClass = { md: "hidden md:table-cell", lg: "hidden lg:table-cell", xl: "hidden xl:table-cell", "2xl": "hidden 2xl:table-cell" };

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  actions,
  toolbar,
  footer,
  emptyMessage = "No records found.",
  minWidth = 960,
}: DataTableProps<T>) {
  return (
    <section className="flex flex-col rounded-xl border border-line bg-surface">
      {toolbar}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm tabular-nums" style={{ minWidth }}>
          <thead>
            <tr className="bg-gray-50 text-xs uppercase tracking-wide text-muted">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn("whitespace-nowrap px-3.5 py-3 font-semibold", alignClass[c.align ?? "left"], c.hideBelow && hideClass[c.hideBelow])}>
                  {c.header}
                </th>
              ))}
              {actions && (
                <th scope="col" className="px-3.5 py-3 text-right font-semibold">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className="px-4 py-12 text-center text-muted">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={getRowId(row)} className="border-t border-gray-100 hover:bg-gray-50/60">
                  {columns.map((c) => (
                    <td key={c.key} className={cn("px-3.5 py-3.5", alignClass[c.align ?? "left"], c.className, c.hideBelow && hideClass[c.hideBelow])}>
                      {c.cell ? c.cell(row) : String((row as Record<string, unknown>)[c.key] ?? "")}
                    </td>
                  ))}
                  {actions && <td className="whitespace-nowrap px-3.5 py-2 text-right">{actions(row)}</td>}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {footer}
    </section>
  );
}

/** Two-line cell: bold main text with muted sub text. */
export function CellStack({ primary, secondary }: { primary: ReactNode; secondary?: ReactNode }) {
  return (
    <div>
      <div className="font-medium">{primary}</div>
      {secondary && <div className="text-xs text-muted">{secondary}</div>}
    </div>
  );
}
