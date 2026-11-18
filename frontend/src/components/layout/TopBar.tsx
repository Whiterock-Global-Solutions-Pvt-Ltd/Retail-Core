"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { Bell, ChevronDown, Loader2, LogOut, Menu, Settings, User } from "lucide-react";
import { initials } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProvider";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import type { AppNotification } from "@/lib/notifications";

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user, businesses, visibleShops, businessId, shopId, setBusinessId, setShopId, scopeChanging, notifications } =
    useApp();

  return (
    <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-4 gap-y-3 border-b border-line bg-surface px-4 py-2.5 sm:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open menu"
        className="flex size-10 items-center justify-center rounded-lg border border-line text-ink-2 lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      <Breadcrumbs />

      <div className="ml-auto flex flex-wrap items-center gap-2.5">
        {scopeChanging && (
          <Loader2 className="size-4 animate-spin text-muted" aria-label="Updating for the selected business and shop" />
        )}
        <ScopeSelect
          label="Business"
          value={businessId}
          onChange={setBusinessId}
          options={[{ value: "all", label: "All businesses" }, ...businesses.map((b) => ({ value: b.id, label: b.name }))]}
        />
        <ScopeSelect
          label="Shop"
          value={shopId}
          onChange={setShopId}
          options={[{ value: "all", label: "All shops" }, ...visibleShops.map((s) => ({ value: s.id, label: s.name }))]}
        />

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
        className="relative flex size-11 items-center justify-center rounded-lg border border-line text-ink-2 hover:bg-gray-50"
      >
        <Bell className="size-[18px]" aria-hidden="true" />
        {total > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {total > 99 ? "99+" : total}
          </span>
        )}
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-80 rounded-xl border border-line bg-surface p-1.5 shadow-lg">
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
                className="flex items-start gap-3 rounded-lg px-3 py-2.5 no-underline hover:bg-gray-50"
              >
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${TONE_DOT[n.tone]}`} aria-hidden="true" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium text-ink">{n.title}</span>
                  <span className="text-xs text-muted">{n.detail}</span>
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-ink-2">{n.count}</span>
              </Link>
            ))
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
    <label className="flex h-10 items-center gap-2 rounded-lg border border-line-strong pl-3 pr-1 text-xs font-medium text-muted">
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
        className="flex h-11 items-center gap-2.5 rounded-lg border border-line pl-1 pr-2.5 hover:bg-gray-50"
      >
        <span className="flex size-[34px] items-center justify-center rounded-full bg-brand text-[13px] font-bold text-white">
          {initials(name)}
        </span>
        <span className="hidden flex-col items-start leading-tight sm:flex">
          <span className="text-[13px] font-semibold">{name}</span>
          <span className="text-[11px] text-muted">{role}</span>
        </span>
        <ChevronDown className="size-3.5 text-muted" aria-hidden="true" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-52 rounded-xl border border-line bg-surface p-1.5 shadow-lg">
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
    <Link role="menuitem" href={href} onClick={onClick} className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm text-ink-2 hover:bg-gray-50">
      {icon}
      {children}
    </Link>
  );
}
