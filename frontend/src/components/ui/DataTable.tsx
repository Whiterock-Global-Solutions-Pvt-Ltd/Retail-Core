"use client";

import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { isInnerControlClick, rowLinkClass, useRowLink } from "./useRowLink";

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

type Breakpoint = "md" | "lg" | "xl" | "2xl";

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Buttons at the end of each row (view / edit / delete). */
  actions?: (row: T) => ReactNode;
  /** Page to open when a row (or card) is clicked. Use instead of a "View" button. */
  rowHref?: (row: T) => string;
  /** Run when a row (or card) is clicked, e.g. to open a drawer. Wins over `rowHref`. */
  onRowClick?: (row: T) => void;
  /** Filter bar or title shown above the table, inside the card. */
  toolbar?: ReactNode;
  /** Pagination or a note shown under the table. */
  footer?: ReactNode;
  emptyMessage?: string;
  /**
   * Comfortable table width on wide screens (from 1536px). On smaller desktops the table takes its natural
   * width instead — hide less important columns there with `hideBelow` — and only scrolls sideways as a last resort.
   */
  minWidth?: number;
  /**
   * Below this screen size the rows are shown as cards instead of a table.
   * Defaults to `lg` (1024px, where the sidebar appears): phones and tablets get cards, laptops and desktops a table.
   */
  cardsBelow?: Breakpoint;
}

const alignClass = { left: "text-left", right: "text-right", center: "text-center" };
// Full class names so Tailwind keeps them
const hideClass = { md: "hidden md:table-cell", lg: "hidden lg:table-cell", xl: "hidden xl:table-cell", "2xl": "hidden 2xl:table-cell" };
const tableShownFrom: Record<Breakpoint, string> = { md: "hidden md:block", lg: "hidden lg:block", xl: "hidden xl:block", "2xl": "hidden 2xl:block" };
const cardsHiddenFrom: Record<Breakpoint, string> = { md: "md:hidden", lg: "lg:hidden", xl: "xl:hidden", "2xl": "2xl:hidden" };

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  actions,
  rowHref,
  onRowClick,
  toolbar,
  footer,
  emptyMessage = "No records found.",
  minWidth = 960,
  cardsBelow,
}: DataTableProps<T>) {
  const openRow = useRowLink();
  // Buttons and links inside the row keep working; only clicks on the row itself count
  const rowClick = (row: T) =>
    onRowClick
      ? (e: MouseEvent) => {
          if (!isInnerControlClick(e)) onRowClick(row);
        }
      : rowHref
        ? (e: MouseEvent) => openRow(e, rowHref(row))
        : undefined;
  const clickable = !!(onRowClick || rowHref);
  // Small tables fit a tablet too; everything else switches to a table where the sidebar appears.
  const breakpoint = cardsBelow ?? (minWidth <= 680 ? "md" : "lg");
  const render = (c: Column<T>, row: T) =>
    c.cell ? c.cell(row) : String((row as Record<string, unknown>)[c.key] ?? "");

  // Card layout: columns without a header (e.g. a select checkbox) sit before the title,
  // the first named column is the title, the rest become label / value rows.
  const leading = columns.filter((c) => !c.header);
  const named = columns.filter((c) => c.header);
  const [titleCol, ...detailCols] = named;

  return (
    <section className="flex flex-col rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in">
      {toolbar}

      {/* Table, on screens wide enough for it */}
      <div className={cn("overflow-x-auto", tableShownFrom[breakpoint])}>
        <table
          className="w-full border-collapse text-sm tabular-nums 2xl:min-w-(--table-min)"
          style={{ "--table-min": `${minWidth}px` } as CSSProperties}
        >
          <thead>
            <tr className="bg-brand-soft text-xs uppercase tracking-wide text-muted">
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
                <tr
                  key={getRowId(row)}
                  onClick={rowClick(row)}
                  className={cn("border-t border-line/60 transition-colors hover:bg-brand-soft/50", clickable && rowLinkClass)}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={cn("px-3.5 py-3.5", alignClass[c.align ?? "left"], c.className, c.hideBelow && hideClass[c.hideBelow])}>
                      {render(c, row)}
                    </td>
                  ))}
                  {actions && <td className="whitespace-nowrap px-3.5 py-2 text-right">{actions(row)}</td>}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Cards, on narrower screens */}
      <ul className={cn("m-0 flex list-none flex-col p-0", cardsHiddenFrom[breakpoint])}>
        {rows.length === 0 ? (
          <li className="px-4 py-12 text-center text-sm text-muted">{emptyMessage}</li>
        ) : (
          rows.map((row) => (
            <li
              key={getRowId(row)}
              onClick={rowClick(row)}
              className={cn(
                "flex flex-col gap-3 border-t border-line/60 px-4 py-3.5 text-sm tabular-nums [overflow-wrap:anywhere] first:border-t-0",
                clickable && cn(rowLinkClass, "hover:bg-brand-soft/50"),
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  {leading.map((c) => (
                    <div key={c.key} className="pt-0.5">
                      {render(c, row)}
                    </div>
                  ))}
                  {titleCol && <div className="min-w-0 font-medium">{render(titleCol, row)}</div>}
                </div>
                {actions && <div className="flex shrink-0 items-center whitespace-nowrap">{actions(row)}</div>}
              </div>

              {detailCols.length > 0 && (
                <dl className="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {detailCols.map((c) => (
                    <div key={c.key} className="flex items-baseline justify-between gap-3">
                      <dt className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted">{c.header}</dt>
                      <dd className="m-0 min-w-0 text-right">{render(c, row)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          ))
        )}
      </ul>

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
