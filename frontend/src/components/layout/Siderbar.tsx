"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProvider";
import { NAV_GROUPS, filterNav } from "./navigation";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn("fixed inset-0 z-30 bg-black/40 lg:hidden", open ? "block" : "hidden")}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar px-3 py-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-3 pb-4">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-[15px] font-bold text-white">R</span>
            <span className="text-lg font-bold text-white">RetailCore</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex size-9 items-center justify-center rounded-lg text-sidebar-text hover:bg-sidebar-active lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* usePathname() is request data, so the links stream in; the fallback shows them without the active state. */}
        <Suspense fallback={<NavLinks pathname="" onClose={onClose} />}>
          <ActiveNavLinks onClose={onClose} />
        </Suspense>

        <p className="px-3 pt-3 text-xs text-sidebar-muted">RetailCore v1.0</p>
      </aside>
    </>
  );
}

function ActiveNavLinks({ onClose }: { onClose: () => void }) {
  return <NavLinks pathname={usePathname()} onClose={onClose} />;
}

function NavLinks({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const { user } = useApp();
  const groups = filterNav(NAV_GROUPS, user.permissions);
  const matches = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // Only the most specific match is active, so /users/audit highlights "Audit Log", not also "Users & Roles".
  const activeHref = groups
    .flatMap((g) => g.items.map((i) => i.href))
    .filter(matches)
    .sort((a, b) => b.length - a.length)[0];
  const isActive = (href: string) => href === activeHref;

  return (
    <nav
      aria-label="Main menu"
      className="no-scrollbar flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto"
    >
      {groups.map((group, gi) => (
        <div key={group.label ?? gi} className="flex flex-col gap-0.5">
          {group.label && (
            <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">
              {group.label}
            </p>
          )}
          {group.items.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                  active
                    ? "bg-sidebar-active font-semibold text-white"
                    : "text-sidebar-text hover:bg-sidebar-active/60 hover:text-white",
                )}
              >
                {active && <span className="absolute -left-1 h-5 w-1 rounded-full bg-brand" aria-hidden="true" />}
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
