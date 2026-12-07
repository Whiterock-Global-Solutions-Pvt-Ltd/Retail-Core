"use client";

import { Fragment, useEffect, useRef, useState, type ComponentProps } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ACCESS_MODULES,
  ACTIONS,
  ACTION_LABELS,
  AREAS,
  normalizePermissions,
  perm,
  splitPermission,
  type Action,
  type Area,
  type Permission,
} from "@/lib/access";

/** A checkbox that can also show "some ticked" (half-filled). */
function TriCheckbox({
  checked,
  mixed,
  className,
  ...props
}: { checked: boolean; mixed: boolean } & Omit<ComponentProps<"input">, "type" | "checked">) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className={cn("size-4 accent-brand disabled:cursor-not-allowed", className)}
      checked={checked}
      aria-checked={mixed ? "mixed" : checked}
      {...props}
    />
  );
}

const MODULES = ACCESS_MODULES.map((m) => ({ label: m.label, areas: AREAS.filter((a) => a.module === m.label) }));
const keysOf = (areas: Area[], actions: readonly Action[] = ACTIONS) =>
  areas.flatMap((a) => a.actions.filter((x) => actions.includes(x)).map((x) => perm(a.id, x)));

interface AccessTableProps {
  /** The permissions ticked now */
  value: Permission[];
  onChange: (next: Permission[]) => void;
  /** The saved permissions: boxes that differ are highlighted */
  saved?: Permission[];
  disabled?: boolean;
}

/**
 * Module-wise permission table: one row per module with its sub-tabs underneath,
 * and View / Add / Edit / Delete / Approve columns. A dash means the action doesn't exist there.
 * Add, Edit, Delete and Approve turn View on; turning View off turns the rest off.
 */
export function AccessTable({ value, onChange, saved, disabled }: AccessTableProps) {
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const has = (p: Permission) => value.includes(p);

  /** Turn a set of boxes on or off, keeping View consistent with the other actions. */
  function set(keys: Permission[], on: boolean) {
    if (on) return onChange(normalizePermissions([...value, ...keys]));
    const off = new Set(keys);
    // No View → nothing else in that sub-tab either
    for (const k of keys) {
      const { area, action } = splitPermission(k);
      if (action === "view") for (const x of area.actions) off.add(perm(area.id, x));
    }
    onChange(value.filter((p) => !off.has(p)));
  }

  /** Box for a group of keys (module column, row "all", or the whole table). */
  function groupBox(keys: Permission[], label: string) {
    if (!keys.length) return <span className="text-gray-300">–</span>;
    const on = keys.filter(has).length;
    const dirty = !!saved && keys.some((k) => has(k) !== saved.includes(k));
    return (
      <TriCheckbox
        checked={on === keys.length}
        mixed={on > 0 && on < keys.length}
        disabled={disabled}
        onChange={() => set(keys, on < keys.length)}
        aria-label={label}
        className={cn(dirty && "outline outline-2 outline-offset-2 outline-amber-400")}
      />
    );
  }

  const cell = "px-2 py-2.5 text-center";
  const total = value.length;
  const allKeys = keysOf(AREAS);

  return (
    // Scrolls inside its own box so the column names stay on screen (sticky header)
    <div className="max-h-[calc(100dvh-11rem)] min-h-80 overflow-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-surface shadow-[0_1px_0_var(--color-line)]">
          <tr className="bg-gray-50 text-xs text-ink">
            <th scope="col" className="px-4 py-3 text-left font-bold uppercase tracking-wide">
              Module / sub-tab
            </th>
            {ACTIONS.map((a) => (
              <th key={a} scope="col" className="w-[76px] px-2 py-3 text-center font-bold uppercase tracking-wide">
                {ACTION_LABELS[a]}
              </th>
            ))}
            <th scope="col" className="w-[76px] px-2 py-3 text-center font-bold uppercase tracking-wide">
              All
            </th>
          </tr>
          <tr className="border-t border-line text-xs text-muted">
            <th scope="row" className="px-4 py-2 text-left font-normal">
              Everything · {total} of {allKeys.length} ticked
            </th>
            {ACTIONS.map((a) => (
              <td key={a} className={cell}>
                {groupBox(keysOf(AREAS, [a]), `${ACTION_LABELS[a]} everywhere`)}
              </td>
            ))}
            <td className={cell}>
              {groupBox(allKeys, "Every permission")}
            </td>
          </tr>
        </thead>
        <tbody>
          {MODULES.map((m) => {
            const single = m.areas.length === 1;
            const open = !closed.has(m.label);
            const moduleKeys = keysOf(m.areas);
            const ticked = moduleKeys.filter(has).length;
            return (
              <Fragment key={m.label}>
                <tr className="border-t border-line bg-gray-50/60">
                  <th scope="rowgroup" className="px-4 py-2.5 text-left">
                    <span className="flex items-center gap-1.5">
                      {single ? (
                        <span className="size-4" aria-hidden="true" />
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setClosed((c) => {
                              const next = new Set(c);
                              if (open) next.add(m.label);
                              else next.delete(m.label);
                              return next;
                            })
                          }
                          aria-expanded={open}
                          aria-label={`${open ? "Hide" : "Show"} ${m.label} sub-tabs`}
                          className="grid size-5 place-items-center rounded text-muted hover:bg-gray-200 hover:text-ink"
                        >
                          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                        </button>
                      )}
                      <span>
                        <span className="block text-[13px] font-semibold text-ink">{m.label}</span>
                        <span className="block text-xs font-normal text-muted">
                          {single
                            ? m.areas[0].hint
                              ? m.areas[0].hint
                              : m.areas[0].label !== m.label
                              ? m.areas[0].label
                              : `${ticked} of ${moduleKeys.length}`
                            : `${m.areas.length} ${m.areas.every((a) => a.card) ? "cards" : "sub-tabs"} · ${ticked} of ${moduleKeys.length} ticked`}
                        </span>
                      </span>
                    </span>
                  </th>
                  {ACTIONS.map((a) => (
                    <td key={a} className={cell}>
                      {groupBox(keysOf(m.areas, [a]), `${ACTION_LABELS[a]} – ${m.label}`)}
                    </td>
                  ))}
                  <td className={cell}>
                    {groupBox(moduleKeys, `All of ${m.label}`)}
                  </td>
                </tr>
                {!single &&
                  open &&
                  m.areas.map((area) => (
                    <tr key={area.id} className="border-t border-gray-100 hover:bg-gray-50/60">
                      <th scope="row" className="py-2.5 pl-12 pr-4 text-left font-normal text-ink-2">
                        {area.label}
                        {area.hint && <span className="block text-xs text-muted">{area.hint}</span>}
                        {area.approveLabel && (
                          <span className="block text-xs text-muted">Approve = {area.approveLabel.toLowerCase()}</span>
                        )}
                      </th>
                      {ACTIONS.map((a) => (
                        <td key={a} className={cell}>
                          {groupBox(area.actions.includes(a) ? [perm(area.id, a)] : [], `${a === "approve" && area.approveLabel ? area.approveLabel : ACTION_LABELS[a]} – ${m.label} › ${area.label}`)}
                        </td>
                      ))}
                      <td className={cell}>
                        {groupBox(keysOf([area]), `All of ${area.label}`)}
                      </td>
                    </tr>
                  ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
