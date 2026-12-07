import Link from "next/link";
import { IfCanOpen } from "@/components/providers/AppProvider";
import { createElement } from "react";
import { cn } from "@/lib/utils";
import { Pill, type BadgeTone } from "@/components/stock/StockBadge";
import type { AuditAction, AuditEntry, UserStatus } from "@/types/users";

/** Tabs across the top of the Users & Roles section. */
/** Tabs across the top of the Users & Roles section, with optional buttons at the right end. */
export function UsersNav({ current, actions }: { current: "users" | "roles" | "audit"; actions?: React.ReactNode }) {
  const tabs = [
    { key: "users", label: "Users", href: "/users" },
    { key: "roles", label: "Roles & permissions", href: "/users/roles" },
  ] as const;
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line print:hidden">
      <nav aria-label="Users and roles" className="flex flex-wrap gap-1">
        {tabs.map((t) => (
          <IfCanOpen key={t.key} href={t.href}>
          <Link
            key={t.key}
            href={t.href}
            aria-current={t.key === current ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex h-11 items-center border-b-2 px-3.5 text-sm no-underline",
              t.key === current
                ? "border-brand font-semibold text-gray-900"
                : "border-transparent text-muted hover:text-gray-900",
            )}
          >
            {t.label}
          </Link>
          </IfCanOpen>
        ))}
      </nav>
      {actions && createElement("div", { className: "flex shrink-0 flex-wrap gap-2.5 pb-2" }, actions)}
    </div>
  );
}

const STATUS_TONE: Record<UserStatus, BadgeTone> = { Active: "green", Inactive: "gray", Suspended: "red" };

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <Pill tone={STATUS_TONE[status]}>{status}</Pill>;
}

const ACTION_TONE: Record<AuditAction, BadgeTone> = {
  Login: "gray",
  Create: "blue",
  Update: "amber",
  Delete: "red",
  Approve: "green",
  Reject: "red",
  Void: "red",
  Review: "green",
  Note: "gray",
  // A password was shown or copied (Password Wallet)
  View: "amber",
};

export function AuditActionBadge({ action }: { action: AuditAction }) {
  return <Pill tone={ACTION_TONE[action]}>{action}</Pill>;
}

/** "Status Pending → Approved", or the plain summary when there are no field changes. */
export function ChangeSummary({ entry, limit }: { entry: AuditEntry; limit?: number }) {
  if (!entry.changes.length) return <span className="text-gray-700">{entry.summary ?? "—"}</span>;
  const shown = limit ? entry.changes.slice(0, limit) : entry.changes;
  const more = entry.changes.length - shown.length;
  return (
    <span className="flex flex-col gap-1">
      {shown.map((c) => (
        <span key={c.field} className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          <span className="text-muted">{c.field}</span>
          <span className="rounded bg-red-50 px-1.5 py-0.5 text-red-700">{c.from || "—"}</span>
          <span aria-label="changed to">→</span>
          <span className="rounded bg-green-50 px-1.5 py-0.5 text-green-700">{c.to || "—"}</span>
        </span>
      ))}
      {more > 0 && <span className="text-xs text-muted">+{more} more</span>}
    </span>
  );
}

/** Label / value pairs for the profile and log detail pages. */
export function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="m-0 text-sm text-gray-900">{children}</dd>
    </div>
  );
}