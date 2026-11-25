import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, Info, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge, type Tone as BadgeTone } from "@/components/ui/Badge";
import { NAV_GROUPS, type NavItem } from "@/components/layout/navigation";
import type { AttentionItem, ModuleSummary, ReportState, SalesPeriod, ShopDetail, Tone } from "@/lib/dashboard";

const num = (n: number) => Math.round(n).toLocaleString("en-US");
const th = "whitespace-nowrap px-2.5 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted";
const thNum = "whitespace-nowrap px-1.5 py-2 text-right text-[11px] font-semibold uppercase tracking-wide text-muted";
const td = "whitespace-nowrap px-2.5 py-1.5";
const tdNum = "whitespace-nowrap px-1.5 py-1.5 text-right";

/**
 * A compact dashboard panel. On large screens its body scrolls on its own if the content is taller
 * than the space it gets, so the whole dashboard stays on one screen.
 */
export function Panel({
  title,
  subtitle,
  link,
  action,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  link?: { href: string; label: string };
  /** A button at the right of the title row */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex min-h-0 flex-col rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in", className)}>
      <div className={cn("flex justify-between gap-3 px-4 pb-2 pt-3", action ? "items-center" : "items-baseline")}>
        <h2 className="text-[15px] font-semibold">
          {title}
          {subtitle && <span className="ml-2 text-xs font-normal text-muted">{subtitle}</span>}
        </h2>
        {link && (
          <Link href={link.href} className="shrink-0 text-[13px] font-medium text-brand">
            {link.label}
          </Link>
        )}
        {action}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">{children}</div>
    </section>
  );
}

/* ---------------- Needs attention ---------------- */

const TONE: Record<Tone, { icon: typeof Info; iconCls: string }> = {
  danger: { icon: OctagonAlert, iconCls: "text-red-700" },
  warning: { icon: AlertTriangle, iconCls: "text-amber-700" },
  info: { icon: Info, iconCls: "text-brand" },
};

/** Everything waiting for someone, across all modules, most urgent first. Each row links to where you act on it. */
export function AttentionList({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) {
    return (
      <p className="m-0 flex items-center gap-2 text-sm text-green-800">
        <CheckCircle2 className="size-4" aria-hidden="true" />
        All caught up — nothing is waiting for you.
      </p>
    );
  }
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {items.map((a) => {
        const t = TONE[a.tone];
        const Icon = t.icon;
        return (
          <li key={a.id} className="border-t border-gray-100 first:border-t-0">
            <Link
              href={a.href}
              className="group -mx-1.5 flex items-start gap-2.5 rounded-md px-1.5 py-1.5 text-[13px] no-underline hover:bg-gray-50"
            >
              <Icon className={cn("mt-px size-4 shrink-0", t.iconCls)} aria-hidden="true" />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="font-semibold text-ink">{a.title}</span>
                <span className="text-muted"> — {a.detail}</span>
              </span>
              <ChevronRight className="mt-px size-4 shrink-0 text-muted group-hover:text-ink" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------- Sales summary table ---------------- */

/** Latest day vs the same day last week, and this month vs the same days last month. Amounts in LKR. */
export function SalesSummary({ periods }: { periods: SalesPeriod[] }) {
  const change = (now: SalesPeriod, before: SalesPeriod) => {
    if (!before.gross) return "—";
    const g = ((now.gross - before.gross) / before.gross) * 100;
    return `${g >= 0 ? "up" : "down"} ${Math.abs(g).toFixed(1)}%`;
  };
  const month = periods[2];
  const pct = (n: number) => (month.gross ? Math.round((n / month.gross) * 100) : 0);

  return (
    <>
      <div className="-mx-2.5 overflow-x-auto">
        <table className="w-full border-collapse text-xs tabular-nums min-[1500px]:text-[13px]">
          <thead>
            <tr className="bg-gray-50">
              <th scope="col" className={th}>
                Period
              </th>
              {["Cash", "Card", "Other", "Total sales"].map((h) => (
                <th key={h} scope="col" className={thNum}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periods.map((p, i) => (
              <tr
                key={p.note}
                className={cn(
                  "border-t",
                  i === 2 ? "border-line-strong" : "border-gray-100",
                  i % 2 === 1 && "text-muted",
                )}
              >
                <th scope="row" className={cn(td, "text-left font-normal")}>
                  <span className={cn("font-medium", i % 2 === 0 && "text-ink")}>{p.label}</span>
                  <span className="ml-1.5 text-xs text-muted">{p.note.toLowerCase()}</span>
                </th>
                <td className={tdNum}>{num(p.cash)}</td>
                <td className={tdNum}>{num(p.card)}</td>
                <td className={tdNum}>{num(p.other)}</td>
                <td className={cn(tdNum, "font-semibold")}>{num(p.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 mt-2 text-xs leading-relaxed text-ink-2">
        Latest day {change(periods[0], periods[1])} on the same day last week · this month{" "}
        {change(periods[2], periods[3])} on the same days last month · paid {pct(month.cash)}% cash, {pct(month.card)}%
        card, {pct(month.other)}% other.
      </p>
    </>
  );
}

/* ---------------- Shops table ---------------- */

const REPORT_TONE: Record<ReportState, BadgeTone> = {
  Reviewed: "success",
  Submitted: "info",
  Rejected: "danger",
  Draft: "warning",
  Missing: "warning",
  Closed: "neutral",
};
const REPORT_TEXT: Record<ReportState, string> = {
  Reviewed: "Reviewed",
  Submitted: "To review",
  Rejected: "Rejected",
  Draft: "Draft only",
  Missing: "Not sent",
  Closed: "Shop inactive",
};

export function ShopTable({ shops }: { shops: ShopDetail[] }) {
  if (shops.length === 0) return <p className="m-0 text-sm text-muted">No shops in this selection.</p>;
  return (
    // Fits the card at any width: fixed columns, long shop names end in "…" (full name on hover)
    <div className="-mx-2.5">
      <table className="w-full table-fixed border-collapse text-xs tabular-nums min-[1500px]:text-[13px]">
        <colgroup>
          <col />
          <col className="w-[5.5rem]" />
          <col className="w-[3.75rem]" />
          <col className="w-[5.75rem]" />
        </colgroup>
        <thead>
          <tr className="bg-gray-50">
            <th scope="col" className={th}>
              Shop
            </th>
            <th scope="col" className={thNum}>
              Sales (LKR)
            </th>
            <th scope="col" className={thNum}>
              vs last
            </th>
            <th scope="col" className={th}>
              Report
            </th>
          </tr>
        </thead>
        <tbody>
          {shops.map((s) => (
            <tr key={s.id} className="border-t border-gray-100">
              <td className={cn(td, "truncate")} title={`${s.label} · Manager: ${s.manager}`}>
                <Link href={`/shops/${s.id}`} className="font-medium text-ink no-underline hover:underline">
                  {s.label}
                </Link>
              </td>
              <td className={cn(tdNum, "font-semibold")}>{num(s.monthSales)}</td>
              <td
                className={cn(
                  tdNum,
                  s.growth === null ? "text-muted" : s.growth < 0 ? "text-red-700" : "text-green-700",
                )}
              >
                {s.growth === null
                  ? "—"
                  : `${s.growth > 0 ? "+" : s.growth < 0 ? "−" : ""}${Math.abs(s.growth).toFixed(1)}%`}
              </td>
              <td className={cn(td, "whitespace-nowrap py-1")}>
                <Badge tone={REPORT_TONE[s.report]} className="px-2 py-0.5">
                  {REPORT_TEXT[s.report]}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- One row per sidebar module ---------------- */

/** Uses the sidebar's own list, so each row has the same name, icon and permission as its menu item. */
export function ModuleSummaryList({
  modules,
  linkFor,
}: {
  modules: ModuleSummary[];
  /** Where the row links to (the module's first sub-tab the user may open), or null to hide the row */
  linkFor: (item: NavItem) => string | null;
}) {
  const nav = NAV_GROUPS.flatMap((g) => g.items);
  const rows = modules.flatMap((m) => {
    const item = nav.find((n) => n.href === m.href);
    const href = item ? linkFor(item) : null;
    return item && href ? [{ m, item: { ...item, href } }] : [];
  });

  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {rows.map(({ m, item }) => {
        const Icon = item.icon;
        return (
          <li key={m.href} className="border-t border-gray-100 first:border-t-0">
            <Link
              href={item.href}
              className="group -mx-1.5 grid grid-cols-[170px_minmax(0,1fr)_16px] items-start gap-3 rounded-md px-1.5 py-1.5 text-[13px] no-underline hover:bg-gray-50"
            >
              <span className="flex items-center gap-2 font-semibold text-ink">
                <Icon className="size-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="leading-snug text-ink-2">{m.summary}</span>
              <ChevronRight className="mt-px size-4 text-muted group-hover:text-ink" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}