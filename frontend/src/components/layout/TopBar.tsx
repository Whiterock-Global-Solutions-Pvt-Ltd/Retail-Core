"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, LogOut, Menu, Search, Settings, User } from "lucide-react";
import { initials } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProvider";

interface TopBarProps {
  onMenuClick: () => void;
  notificationCount?: number;
}

export function TopBar({ onMenuClick, notificationCount = 0 }: TopBarProps) {
  const { user, businesses, visibleShops, businessId, shopId, setBusinessId, setShopId } = useApp();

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

      <label className="flex h-10 max-w-md flex-1 basis-60 items-center gap-2 rounded-lg border border-line-strong bg-gray-50 px-3 text-muted">
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="sr-only">Search</span>
        <input
          type="search"
          placeholder="Search products, sales, staff…"
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
        />
      </label>

      <div className="ml-auto flex flex-wrap items-center gap-2.5">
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

        <button
          type="button"
          aria-label={`Notifications${notificationCount ? `, ${notificationCount} unread` : ""}`}
          className="relative flex size-11 items-center justify-center rounded-lg border border-line text-ink-2 hover:bg-gray-50"
        >
          <Bell className="size-[18px]" aria-hidden="true" />
          {notificationCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
              {notificationCount}
            </span>
          )}
        </button>

        <UserMenu name={user.fullName} role={user.role} />
      </div>
    </header>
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

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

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
          <MenuLink href="/profile" icon={<User className="size-4" />}>My profile</MenuLink>
          <MenuLink href="/admin/settings" icon={<Settings className="size-4" />}>Settings</MenuLink>
          <div className="my-1 border-t border-line" />
          <MenuLink href="/login" icon={<LogOut className="size-4" />}>Sign out</MenuLink>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link role="menuitem" href={href} className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm text-ink-2 hover:bg-gray-50">
      {icon}
      {children}
    </Link>
  );
}
