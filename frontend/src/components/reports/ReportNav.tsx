"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/daily-reports", label: "Report history" },
  { href: "/daily-reports/new", label: "Submit daily report" },
  { href: "/daily-reports/summary", label: "Branch daily summary" },
  { href: "/daily-reports/review", label: "Manager review" },
];

/** The section tabs shown under the page title on every Daily Reports screen. */
export function ReportNav({ pendingReviews }: { pendingReviews?: number }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/daily-reports" ? pathname === href || /^\/daily-reports\/DR-/.test(pathname) : pathname === href;

  return (
    <nav aria-label="Daily report sections" className="flex gap-1 overflow-x-auto border-b border-line">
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
  );
}