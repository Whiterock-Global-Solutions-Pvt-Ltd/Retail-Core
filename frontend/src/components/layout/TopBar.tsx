"use client";

import { Suspense, useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { AlertTriangle, Bell, ChevronDown, Loader2, LogOut, Menu, Settings, User } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProvider";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import type { AppNotification } from "@/lib/notifications";
import { showAttentionDialog } from "@/components/layout/AttentionDialog";
import { DashboardShopFilter } from "@/components/layout/DashboardShopFilter";

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user, businesses, visibleShops, businessId, shopId, setBusinessId, setShopId, scopeChanging, notifications, can } =
    useApp();

  return (
    <header className="sticky top-2 z-20 mx-2 mt-2 flex min-h-16 flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line/70 bg-surface/85 px-4 py-2.5 shadow-card backdrop-blur-md sm:px-5">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open menu"
        className="flex size-10 items-center justify-center rounded-xl border border-line/70 text-ink-2 hover:bg-brand-soft lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      <Breadcrumbs />

      <div className="ml-auto flex flex-wrap items-center gap-2.5">
        {scopeChanging && (
          <Loader2 className="size-4 animate-spin text-muted" aria-label="Updating for the selected business and shop" />
        )}

        {/* Reads the URL, so it sits in Suspense (Cache Components) */}
        <Suspense fallback={null}>
          <DashboardShopFilter />
        </Suspense>

        {can("stock.products.view") && <StockWarning notifications={notifications} />}

        <NotificationMenu notifications={notifications} />

        <UserMenu name={user.fullName} role={user.role} />
      </div>
    </header>
  );
}

/** Close a popover when clicking outside it or pressing Escape. */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

/**
 * Red (out of stock) or amber (only low / reorder level) chip that stays in the top bar until stock is fixed.
 * Counts follow the Business / Shop chosen in the top bar. Hidden when every product is in stock.
 */
function StockWarning({ notifications }: { notifications: AppNotification[] }) {
  const out = notifications.find((n) => n.id === "out")?.count ?? 0;
  const low = notifications.find((n) => n.id === "low")?.count ?? 0;
  if (!out && !low) return null;

  const parts = [out && `${out} out of stock`, low && `${low} low`].filter(Boolean).join(" · ");
  return (
    <Link
      href="/stock/products?status=restock"
      title={`${parts}. Open the products that need restocking.`}
      aria-label={`Stock warning: ${parts}`}
      className={cn(
        "flex h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold no-underline",
        out
          ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
          : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
      )}
    >
      <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">{parts}</span>
      <span className="sm:hidden">{out + low}</span>
    </Link>
  );
}

const TONE_DOT: Record<AppNotification["tone"], string> = {
  info: "bg-brand",
  warning: "bg-amber-500",
  danger: "bg-red-600",
};

function NotificationMenu({ notifications }: { notifications: AppNotification[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  const total = notifications.reduce((sum, n) => sum + n.count, 0);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Notifications${total ? `, ${total} need attention` : ""}`}
        onClick={() => setOpen((v) => !v)}
        className="relative flex size-11 items-center justify-center rounded-xl border border-line/70 text-ink-2 transition-colors hover:bg-brand-soft hover:text-brand"
      >
        <Bell className="size-[18px]" aria-hidden="true" />
        {total > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {total > 99 ? "99+" : total}
          </span>
        )}
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-80 rounded-2xl border border-line/70 bg-surface p-1.5 shadow-card-hover">
          <p className="m-0 px-3 pb-1 pt-2 text-sm font-semibold">Notifications</p>
          {notifications.length === 0 ? (
            <p className="m-0 px-3 py-2.5 text-sm text-muted">You&apos;re all caught up.</p>
          ) : (
            notifications.map((n) => (
              <Link
                key={n.id}
                role="menuitem"
                href={n.href}
                onClick={() => setOpen(false)}
                className="flex items-start gap-3 rounded-lg px-3 py-2.5 no-underline hover:bg-brand-soft"
              >
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${TONE_DOT[n.tone]}`} aria-hidden="true" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium text-ink">{n.title}</span>
                  <span className="text-xs text-muted">{n.detail}</span>
                </span>
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">{n.count}</span>
              </Link>
            ))
          )}
          {notifications.length > 0 && (
            <>
              <div className="my-1 border-t border-line" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  showAttentionDialog();
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand hover:bg-brand-soft"
              >
                Show today&apos;s summary
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ScopeSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex h-10 items-center gap-2 rounded-xl border border-line-strong pl-3 pr-1 text-xs font-medium text-muted">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 bg-transparent pr-1 text-sm font-semibold text-ink outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function UserMenu({ name, role }: { name: string; role: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 items-center gap-2.5 rounded-full border border-line/70 pl-1 pr-3 transition-colors hover:bg-brand-soft"
      >
        <span className="flex size-[34px] items-center justify-center rounded-full bg-gradient-to-br from-brand to-sidebar-2 text-[13px] font-bold text-white ring-2 ring-sidebar-accent/70 ring-offset-1">
          {initials(name)}
        </span>
        <span className="hidden flex-col items-start leading-tight sm:flex">
          <span className="text-[13px] font-semibold">{name}</span>
          <span className="text-[11px] text-muted">{role}</span>
        </span>
        <ChevronDown className="size-3.5 text-muted" aria-hidden="true" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-52 rounded-2xl border border-line/70 bg-surface p-1.5 shadow-card-hover">
          <MenuLink href="/profile" icon={<User className="size-4" />} onClick={() => setOpen(false)}>
            My profile
          </MenuLink>
          <MenuLink href="/settings" icon={<Settings className="size-4" />} onClick={() => setOpen(false)}>
            Settings
          </MenuLink>
          <div className="my-1 border-t border-line" />
          <MenuLink href="/login" icon={<LogOut className="size-4" />} onClick={() => setOpen(false)}>
            Sign out
          </MenuLink>
        </div>
      )}
    </div>
  );
}

function MenuLink({
  href,
  icon,
  onClick,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link role="menuitem" href={href} onClick={onClick} className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm text-ink-2 hover:bg-brand-soft">
      {icon}
      {children}
    </Link>
  );
}
