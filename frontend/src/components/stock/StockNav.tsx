"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/stock/products", label: "Products" },
  { href: "/stock/products/new", label: "Add product" },
  { href: "/stock/barcodes", label: "Barcodes" },
  { href: "/stock/adjustments", label: "Stock adjustments" },
  { href: "/stock/movements", label: "Movement history & alerts" },
];

/** The section tabs shown under the page title on every Stock screen. */
export function StockNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/stock/products"
      ? pathname.startsWith("/stock/products") && pathname !== "/stock/products/new"
      : pathname === href;

  return (
    <nav aria-label="Stock sections" className="flex gap-1 overflow-x-auto border-b border-line">
      {LINKS.map((l) => {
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
  );
}