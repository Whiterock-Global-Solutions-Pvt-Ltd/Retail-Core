"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, GripVertical, LayoutGrid, Minus, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useApp } from "@/components/providers/AppProvider";
import { cn } from "@/lib/utils";

/** Card widths, in twelfths of the row (desktop). */
const WIDTHS = [4, 5, 6, 7, 8, 12] as const;
type Width = (typeof WIDTHS)[number];
const HEIGHTS = ["auto", "s", "m", "l"] as const;
type Height = (typeof HEIGHTS)[number];

// Full class names so Tailwind keeps them
const SPAN: Record<Width, string> = {
  4: "xl:col-span-4",
  5: "xl:col-span-5",
  6: "xl:col-span-6",
  7: "xl:col-span-7",
  8: "xl:col-span-8",
  12: "xl:col-span-12",
};
const HEIGHT_CLASS: Record<Height, string> = { auto: "", s: "xl:h-[300px]", m: "xl:h-[420px]", l: "xl:h-[560px]" };
const HEIGHT_LABEL: Record<Height, string> = { auto: "Auto", s: "Short", m: "Medium", l: "Tall" };

export interface DashboardCardDef {
  id: string;
  title: string;
  /** The card itself (a Panel), rendered on the server */
  node: ReactNode;
  /** Default size */
  width: Width;
  height: Height;
}

interface Layout {
  order: string[];
  size: Record<string, { w: Width; h: Height }>;
  hidden: string[];
}

/* ---- Saved layout: per user, in this browser (Django later: /api/my-dashboard-layout/) ---- */
const EVENT = "rc-dashboard-layout";
const keyFor = (userId: string) => `rc.dashboardLayout.${userId}`;
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
};
function writeLayout(userId: string, layout: Layout | null) {
  try {
    if (layout) localStorage.setItem(keyFor(userId), JSON.stringify(layout));
    else localStorage.removeItem(keyFor(userId));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/** The saved layout merged with the cards this user may see: new cards go at the end, unknown ids are dropped. */
function resolve(cards: DashboardCardDef[], saved: Partial<Layout> | null): Layout {
  const ids = cards.map((c) => c.id);
  const order = [...(saved?.order ?? []).filter((id) => ids.includes(id)), ...ids.filter((id) => !saved?.order?.includes(id))];
  const size = Object.fromEntries(
    cards.map((c) => {
      const s = saved?.size?.[c.id];
      const w = s && WIDTHS.includes(s.w) ? s.w : c.width;
      const h = s && HEIGHTS.includes(s.h) ? s.h : c.height;
      return [c.id, { w, h }];
    }),
  );
  return { order, size, hidden: (saved?.hidden ?? []).filter((id) => ids.includes(id)) };
}

/**
 * The dashboard's cards on a 12-column grid. "Customize" lets each user drag cards into a new order
 * (or use the arrows), change their width and height, and hide or show them. Saved per user in this browser.
 */
export function DashboardGrid({ cards, intro }: { cards: DashboardCardDef[]; intro: ReactNode }) {
  const { user } = useApp();
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(keyFor(user.id));
      } catch {
        return null;
      }
    },
    () => null, // the server always draws the default layout
  );
  const saved = useMemo<Layout>(() => {
    try {
      return resolve(cards, raw ? JSON.parse(raw) : null);
    } catch {
      return resolve(cards, null);
    }
  }, [cards, raw]);

  // While customizing, changes are kept here until "Done"
  const [draft, setDraft] = useState<Layout | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const editing = draft !== null;
  const layout = draft ?? saved;
  const byId = new Map(cards.map((c) => [c.id, c]));
  const visible = layout.order.filter((id) => !layout.hidden.includes(id));

  const update = (fn: (l: Layout) => Layout) => setDraft((d) => fn(d ?? saved));
  const move = (id: string, to: number) =>
    update((l) => {
      const order = l.order.filter((x) => x !== id);
      order.splice(Math.max(0, Math.min(to, order.length)), 0, id);
      return { ...l, order };
    });
  /** Move `id` to where `target` is (used by drag and drop and the arrows) */
  // Taking the card out shifts later ones back by one, so the target's old index lands it
  // after the target when moving forward and before it when moving back
  const moveTo = (id: string, target: string) => {
    if (id !== target) move(id, layout.order.indexOf(target));
  };
  const neighbour = (id: string, dir: -1 | 1) => visible[visible.indexOf(id) + dir];
  const resize = (id: string, dir: -1 | 1) =>
    update((l) => {
      const cur = WIDTHS.indexOf(l.size[id].w);
      const w = WIDTHS[Math.max(0, Math.min(WIDTHS.length - 1, cur + dir))];
      return { ...l, size: { ...l.size, [id]: { ...l.size[id], w } } };
    });
  const setHeight = (id: string, h: Height) => update((l) => ({ ...l, size: { ...l.size, [id]: { ...l.size[id], h } } }));
  const toggleHidden = (id: string) =>
    update((l) => ({ ...l, hidden: l.hidden.includes(id) ? l.hidden.filter((x) => x !== id) : [...l.hidden, id] }));

  const smallBtn =
    "grid size-7 place-items-center rounded-md border border-line bg-surface text-ink-2 hover:bg-gray-50 disabled:opacity-40";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        {intro}
        {editing ? (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" aria-hidden="true" />} onClick={() => setDraft(resolve(cards, null))}>
              Reset to default
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                writeLayout(user.id, draft);
                setDraft(null);
              }}
            >
              Done
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="secondary" icon={<LayoutGrid className="size-4" aria-hidden="true" />} onClick={() => setDraft(saved)}>
            Customize
          </Button>
        )}
      </header>

      {editing && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-brand/40 bg-brand-soft/40 px-4 py-2.5 text-[13px] text-ink-2">
          <span className="font-medium">Customizing:</span> drag cards by the handle to move them, or use the arrows. Change width with − / +, pick a
          height, or hide a card.
          {layout.hidden.length > 0 && (
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted">Hidden:</span>
              {layout.hidden.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleHidden(id)}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium hover:border-brand"
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  {byId.get(id)?.title}
                </button>
              ))}
            </span>
          )}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-12">
        {visible.map((id) => {
          const card = byId.get(id);
          if (!card) return null;
          const { w, h } = layout.size[id];
          return (
            <div
              key={id}
              className={cn(
                "relative flex min-h-0 min-w-0 flex-col",
                SPAN[w],
                HEIGHT_CLASS[h],
                editing && "rounded-xl outline-2 outline-dashed outline-offset-2 outline-brand/40",
                editing && overId === id && dragId !== id && "outline-brand",
                dragId === id && "opacity-50",
              )}
              draggable={editing}
              onDragStart={(e) => {
                setDragId(id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                setOverId(id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId) moveTo(dragId, id);
                setDragId(null);
                setOverId(null);
              }}
              onDragEnd={() => {
                setDragId(null);
                setOverId(null);
              }}
            >
              {editing && (
                <div className="absolute inset-x-2 top-2 z-20 flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface/95 p-1.5 shadow-lg backdrop-blur">
                  <span className="grid size-7 cursor-grab place-items-center text-muted" title="Drag to move" aria-hidden="true">
                    <GripVertical className="size-4" />
                  </span>
                  <span className="mr-auto truncate text-[13px] font-semibold">{card.title}</span>
                  <button type="button" className={smallBtn} onClick={() => moveTo(id, neighbour(id, -1))} disabled={!neighbour(id, -1)} aria-label={`Move ${card.title} earlier`}>
                    <ArrowLeft className="size-3.5" />
                  </button>
                  <button type="button" className={smallBtn} onClick={() => moveTo(id, neighbour(id, 1))} disabled={!neighbour(id, 1)} aria-label={`Move ${card.title} later`}>
                    <ArrowRight className="size-3.5" />
                  </button>
                  <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
                  <button type="button" className={smallBtn} onClick={() => resize(id, -1)} disabled={w === WIDTHS[0]} aria-label={`Make ${card.title} narrower`}>
                    <Minus className="size-3.5" />
                  </button>
                  <span className="w-10 text-center text-xs tabular-nums text-muted" title="Width">
                    {Math.round((w / 12) * 100)}%
                  </span>
                  <button type="button" className={smallBtn} onClick={() => resize(id, 1)} disabled={w === 12} aria-label={`Make ${card.title} wider`}>
                    <Plus className="size-3.5" />
                  </button>
                  <select
                    value={h}
                    onChange={(e) => setHeight(id, e.target.value as Height)}
                    aria-label={`Height of ${card.title}`}
                    className="h-7 rounded-md border border-line bg-surface px-1.5 text-xs"
                  >
                    {HEIGHTS.map((x) => (
                      <option key={x} value={x}>
                        {HEIGHT_LABEL[x]}
                      </option>
                    ))}
                  </select>
                  <button type="button" className={smallBtn} onClick={() => toggleHidden(id)} aria-label={`Hide ${card.title}`} title="Hide">
                    <EyeOff className="size-3.5" />
                  </button>
                </div>
              )}
              {/* Clicks inside the card are off while customizing, so dragging doesn't follow links */}
              <div className={cn("flex min-h-0 flex-1 flex-col", editing && "pointer-events-none select-none")}>{card.node}</div>
            </div>
          );
        })}
        {visible.length === 0 && (
          <p className="m-0 rounded-xl border border-dashed border-line-strong p-6 text-center text-sm text-muted xl:col-span-12">
            All cards are hidden. {editing ? "Click a hidden card above to show it again." : "Use Customize to show them again."}
          </p>
        )}
      </div>
    </div>
  );
}
