import {
  BarChart3,
  Boxes,
  Building2,
  CalendarClock,
  KeyRound,
  LayoutDashboard,
  ReceiptText,
  ScrollText,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tag,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/types";
import { firstVisibleHref } from "@/lib/access";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /**
   * Where the link goes, when that differs from `href`: the module's first sub-tab the user may open.
   * Set by filterNav. `href` stays the module's URL so the active link and breadcrumbs still match.
   */
  to?: string;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

/** One place to add, rename or reorder modules in the sidebar. */
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Shop Management", href: "/shops", icon: Store },
      { label: "Sales Management", href: "/sales", icon: ShoppingCart },
      { label: "Stock Management", href: "/stock", icon: Boxes },
      { label: "Suppliers", href: "/suppliers", icon: Truck },
      { label: "Expenses", href: "/expenses", icon: ReceiptText },
      { label: "Staff", href: "/staff", icon: Users },
      { label: "Staff Attendance", href: "/attendance", icon: CalendarClock },
      { label: "Offers & Promotions", href: "/promotions", icon: Tag },
      { label: "Property Management", href: "/property", icon: Building2 },
      { label: "Reports", href: "/reports", icon: BarChart3 },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Users & Roles", href: "/users", icon: ShieldCheck },
      { label: "Password Wallet", href: "/passwords", icon: KeyRound },
      { label: "Audit Log", href: "/users/audit", icon: ScrollText },
    ],
  },
];

/**
 * Hide modules the user can't see any sub-tab of (see @/lib/access), and point each link at the
 * first sub-tab they may open. The backend must still enforce this.
 */
export function filterNav(groups: NavGroup[], permissions: Permission[] | "*"): NavGroup[] {
  if (permissions === "*") return groups;
  return groups
    .map((g) => ({
      ...g,
      items: g.items.flatMap((i) => {
        const to = firstVisibleHref(permissions, i.href);
        return to ? [{ ...i, to: to === i.href ? undefined : to }] : [];
      }),
    }))
    .filter((g) => g.items.length > 0);
}
