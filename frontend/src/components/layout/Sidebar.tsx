"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProvider";
import { NAV_GROUPS, filterNav } from "@/components/layout/navigation";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  /** Desktop only: show an icon-only rail. The mobile drawer always shows full labels. */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export function Sidebar({ open, onClose, collapsed = false, onToggleCollapsed }: SidebarProps) {
  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn("fixed inset-0 z-30 bg-sidebar/50 backdrop-blur-sm lg:hidden", open ? "block" : "hidden")}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col bg-gradient-to-b from-sidebar to-sidebar-2 px-3 py-5 transition-[transform,width] duration-200",
          // Desktop: a floating, rounded panel with a gap around it.
          "lg:sticky lg:top-2 lg:m-2 lg:mr-0 lg:h-[calc(100vh-1rem)] lg:translate-x-0 lg:rounded-2xl lg:shadow-card-hover",
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full",
          collapsed && "lg:w-16 lg:px-2",
        )}
      >
        <div className={cn("flex items-center justify-between px-3 pb-4", collapsed && "lg:flex-col lg:gap-3 lg:px-0")}>
          <Link href="/dashboard" className="flex items-center gap-2.5" title="RetailCore">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sidebar-accent to-brand-5 text-base font-bold text-sidebar shadow-md shadow-black/30">
              R
            </span>
            <span className={cn("text-lg font-bold tracking-tight text-white", collapsed && "lg:hidden")}>RetailCore</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex size-9 items-center justify-center rounded-lg text-sidebar-text hover:bg-sidebar-active lg:hidden"
          >
            <X className="size-5" />
          </button>
          {onToggleCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Minimize sidebar"}
              aria-expanded={!collapsed}
              title={collapsed ? "Expand sidebar" : "Minimize sidebar"}
              className="hidden size-8 items-center justify-center rounded-lg text-sidebar-text hover:bg-sidebar-active hover:text-white lg:flex"
            >
              {collapsed ? <ChevronsRight className="size-[18px]" /> : <ChevronsLeft className="size-[18px]" />}
            </button>
          )}
        </div>

        {/* usePathname() is request data, so the links stream in; the fallback shows them without the active state. */}
        <Suspense fallback={<NavLinks pathname="" onClose={onClose} collapsed={collapsed} />}>
          <ActiveNavLinks onClose={onClose} collapsed={collapsed} />
        </Suspense>

        <p
          className={cn(
            "mt-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-sidebar-muted",
            collapsed && "lg:hidden",
          )}
        >
          RetailCore v1.0
        </p>
      </aside>
    </>
  );
}

function ActiveNavLinks({ onClose, collapsed }: { onClose: () => void; collapsed: boolean }) {
  return <NavLinks pathname={usePathname()} onClose={onClose} collapsed={collapsed} />;
}

function NavLinks({ pathname, onClose, collapsed }: { pathname: string; onClose: () => void; collapsed: boolean }) {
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
            <>
              <p
                className={cn(
                  "px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted",
                  collapsed && "lg:hidden",
                )}
              >
                {group.label}
              </p>
              {collapsed && <hr className="mx-2 my-2 hidden border-white/10 lg:block" aria-hidden="true" />}
            </>
          )}
          {group.items.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.to ?? item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                  collapsed && "lg:justify-center lg:px-0",
                  active
                    ? "bg-white/10 font-semibold text-sidebar-accent ring-1 ring-inset ring-white/10"
                    : "text-sidebar-text/85 hover:bg-white/5 hover:text-white",
                )}
              >
                {active && <span className="absolute -left-1 h-5 w-1 rounded-full bg-sidebar-accent" aria-hidden="true" />}
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                <span className={cn("truncate", collapsed && "lg:sr-only")}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
