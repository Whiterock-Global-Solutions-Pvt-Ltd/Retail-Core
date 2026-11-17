"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/promotions", label: "Promotions" },
  { href: "/promotions/new", label: "Create promotion" },
  { href: "/promotions/performance", label: "Promotion performance" },
];

/** The section tabs shown under the page title on every Promotions screen. */
export function PromotionNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/promotions" ? pathname === "/promotions" || /^\/promotions\/PRM-/.test(pathname) : pathname === href;

  return (
    <nav aria-label="Promotion sections" className="flex gap-1 overflow-x-auto border-b border-line">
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