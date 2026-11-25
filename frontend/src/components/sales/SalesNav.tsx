"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProvider";

const LINKS = [
  { href: "/sales", label: "Sales records" },
  { href: "/sales/daily-reports", label: "Daily reports" },
  { href: "/sales/daily-reports/summary", label: "Branch daily summary" },
  { href: "/sales/daily-reports/review", label: "Manager review" },
];

/**
 * The tabs on every Sales Management screen (bills and daily reports), with optional buttons at the right end.
 * Daily reports are each shop's end-of-day record: the day's sales and the cash count.
 */
export function SalesNav({ pendingReviews, actions }: { pendingReviews?: number; actions?: ReactNode }) {
  const pathname = usePathname();
  const { canOpen } = useApp(); // hide sub-tabs the role can't see
  const isActive = (href: string) => {
    if (href === "/sales") return pathname === "/sales" || /^\/sales\/SR-/.test(pathname);
    if (href === "/sales/daily-reports")
      return pathname === href || pathname === "/sales/daily-reports/new" || /^\/sales\/daily-reports\/DR-/.test(pathname);
    return pathname === href;
  };

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line">
      <nav aria-label="Sales sections" className="flex gap-1 overflow-x-auto">
        {LINKS.filter((l) => canOpen(l.href)).map((l) => {
          const active = isActive(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 text-sm no-underline",
                active ? "border-brand font-semibold text-gray-900" : "border-transparent text-muted hover:text-gray-900",
              )}
            >
              {l.label}
              {l.href === "/sales/daily-reports/review" && pendingReviews ? (
                <span className="rounded-full bg-brand px-1.5 text-xs font-semibold leading-5 text-white">{pendingReviews}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      {actions && <div className="flex shrink-0 flex-wrap gap-2.5 pb-2">{actions}</div>}
    </div>
  );
}
