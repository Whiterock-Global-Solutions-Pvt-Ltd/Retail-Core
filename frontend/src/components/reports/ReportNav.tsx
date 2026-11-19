"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/daily-reports", label: "Report history" },
  { href: "/daily-reports/new", label: "Submit daily report" },
  { href: "/daily-reports/summary", label: "Branch daily summary" },
  { href: "/daily-reports/review", label: "Manager review" },
];

/** The section tabs shown on every Daily Reports screen, with optional buttons at the right end. */
export function ReportNav({ pendingReviews, actions }: { pendingReviews?: number; actions?: ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/daily-reports" ? pathname === href || /^\/daily-reports\/DR-/.test(pathname) : pathname === href;

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line">
      <nav aria-label="Daily report sections" className="flex gap-1 overflow-x-auto">
        {LINKS.map((l) => {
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
              {l.href === "/daily-reports/review" && pendingReviews ? (
                <span className="rounded-full bg-brand px-1.5 text-xs font-semibold leading-5 text-white">
                  {pendingReviews}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      {actions && <div className="flex shrink-0 flex-wrap gap-2.5 pb-2">{actions}</div>}
    </div>
  );
}