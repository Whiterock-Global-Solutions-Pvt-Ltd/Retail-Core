"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProvider";

const LINKS = [
  { href: "/stock/products", label: "Products" },
  { href: "/stock/barcodes", label: "Barcodes" },
  { href: "/stock/adjustments", label: "Stock adjustments" },
  { href: "/stock/movements", label: "Movement history & alerts" },
];

/** The section tabs shown on every Stock screen, with optional buttons at the right end. */
export function StockNav({ actions }: { actions?: ReactNode }) {
  const pathname = usePathname();
  const { canOpen } = useApp(); // hide sub-tabs the role can't see
  const isActive = (href: string) =>
    href === "/stock/products"
      ? pathname.startsWith("/stock/products") && pathname !== "/stock/products/new"
      : pathname === href;

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line">
      <nav aria-label="Stock sections" className="flex gap-1 overflow-x-auto">
        {LINKS.filter((l) => canOpen(l.href)).map((l) => {
          const active = isActive(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center whitespace-nowrap border-b-2 px-3.5 text-sm no-underline",
                active ? "border-brand font-semibold text-gray-900" : "border-transparent text-muted hover:text-gray-900",
              )}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
      {actions && <div className="flex shrink-0 flex-wrap gap-2.5 pb-2">{actions}</div>}
    </div>
  );
}