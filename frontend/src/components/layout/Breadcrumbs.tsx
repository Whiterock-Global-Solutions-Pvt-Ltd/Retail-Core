"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, House } from "lucide-react";
import { NAV_GROUPS } from "@/components/layout/navigation";

/** Names for the fixed parts of a URL. Anything not listed here is a record id (or a report name). */
const WORDS: Record<string, string> = {
  new: "New",
  edit: "Edit",
  approvals: "Approvals",
  history: "History",
  holidays: "Staff leave",
  "company-holidays": "Company holidays",
  overtime: "Overtime",
  rota: "Rota",
  wages: "Wages",
  review: "Review",
  summary: "Summary",
  categories: "Categories",
  performance: "Performance",
  adjustments: "Adjustments",
  barcodes: "Barcodes",
  movements: "Movements",
  products: "Products",
  branches: "Branches",
  roles: "Roles",
  purchases: "Purchase orders",
  payments: "Payments",
  "daily-reports": "Daily reports",
  maintenance: "Maintenance",
  waste: "Waste collection",
  licences: "Licences",
};

/** Pages that open from the user menu, not the sidebar. */
const EXTRA = [
  { label: "My profile", href: "/profile" },
  { label: "Settings", href: "/settings" },
];
/** Modules with no record details page (only /[id]/edit), so the record ID gets no "Details" step. */
const NO_DETAILS = new Set(["/expenses"]);
/** These URLs are the module's main page (the sidebar link redirects there), so they get no step of their own. */
const MAIN_PAGES = new Set(["/stock/products", "/reports/shop-comparison"]);

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");

export interface Crumb {
  label: string;
  href: string;
}

/** "/stock/products/p12/edit" → Stock Management › Details › Edit */
export function buildCrumbs(pathname: string): Crumb[] {
  const pages = [...NAV_GROUPS.flatMap((g) => g.items), ...EXTRA];
  // The longest match wins, so /users/audit is "Audit Log" and not "Users & Roles".
  const base = pages
    .filter((p) => pathname === p.href || pathname.startsWith(`${p.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!base) return [];

  const crumbs: Crumb[] = [{ label: base.label, href: base.href }];
  let href = base.href;
    for (const seg of pathname.slice(base.href.length).split("/").filter(Boolean)) {
    href += `/${seg}`;
    if (MAIN_PAGES.has(href)) continue;
    const isRecordId = !WORDS[seg] && base.href !== "/reports";
    if (isRecordId && NO_DETAILS.has(base.href)) continue; // no details page to link to
    crumbs.push({ label: WORDS[seg] ?? (base.href === "/reports" ? titleCase(seg) : "Details"), href });
  }
  return crumbs;
}

/** Where you are, e.g. Home › Sales Management › Details › Edit. Each step except the last is a link. */
export function Breadcrumbs() {
  const crumbs = buildCrumbs(usePathname());
  if (crumbs.length === 0) return <div className="flex-1" />;

  return (
    <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
      <ol className="m-0 flex list-none items-center gap-2 p-0 text-[15px]">
        {crumbs[0].href !== "/dashboard" && (
          <li className="flex shrink-0 items-center gap-2">
            <Link href="/dashboard" aria-label="Dashboard" className="flex text-muted hover:text-ink">
              <House className="size-[18px]" aria-hidden="true" />
            </Link>
            <ChevronRight className="size-4 text-gray-400" aria-hidden="true" />
          </li>
        )}
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            // On phones only the last two steps show, so the bar doesn't wrap.
            <li
              key={c.href}
              className={`min-w-0 items-center gap-2 ${i < crumbs.length - 2 ? "hidden sm:flex" : "flex"}`}
            >
              {last ? (
                <span aria-current="page" className="truncate py-0.5 text-lg font-bold leading-normal text-ink sm:text-xl">
                  {c.label}
                </span>
              ) : (
                <>
                  <Link
                    href={c.href}
                    className="truncate font-medium text-muted no-underline hover:text-ink hover:underline"
                  >
                    {c.label}
                  </Link>
                  <ChevronRight className="size-4 shrink-0 text-gray-400" aria-hidden="true" />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}