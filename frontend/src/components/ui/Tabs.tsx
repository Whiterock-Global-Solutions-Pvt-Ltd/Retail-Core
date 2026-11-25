"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProvider";

export interface TabItem {
  label: string;
  href: string;
}

/** Module sub-navigation, e.g. Products | Barcodes. The active tab follows the URL. Optional buttons sit at the right end. */
export function Tabs({ items, actions }: { items: TabItem[]; actions?: ReactNode }) {
  const pathname = usePathname();
  // Sub-tabs the user's role can't see are left out
  const { canOpen } = useApp();
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line">
      <nav aria-label="Section" className="flex flex-wrap gap-1">
        {items.filter((t) => canOpen(t.href)).map((t) => {
          const active = pathname === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex h-11 items-center border-b-2 px-3.5 text-sm",
                active ? "border-brand font-semibold text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
      {actions && <div className="flex shrink-0 flex-wrap gap-2.5 pb-2">{actions}</div>}
    </div>
  );
}