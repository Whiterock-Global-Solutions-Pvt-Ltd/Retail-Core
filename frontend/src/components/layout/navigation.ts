import {
  BarChart3,
  Boxes,
  CalendarClock,
  ClipboardList,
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

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Hidden from users without this permission. Omit to show to everyone. */
  permission?: Permission;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

/** One place to add, rename or reorder modules in the sidebar. */
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "view_dashboard" },
      { label: "Shop Management", href: "/shops", icon: Store, permission: "manage_shops" },
      { label: "Sales Management", href: "/sales", icon: ShoppingCart, permission: "manage_sales" },
      { label: "Stock Management", href: "/stock", icon: Boxes, permission: "manage_stock" },
      { label: "Suppliers", href: "/suppliers", icon: Truck, permission: "manage_suppliers" },
      { label: "Expenses", href: "/expenses", icon: ReceiptText, permission: "manage_expenses" },
      { label: "Staff", href: "/staff", icon: Users, permission: "manage_staff" },
      { label: "Staff Attendance", href: "/attendance", icon: CalendarClock, permission: "manage_attendance" },
      { label: "Daily Reports", href: "/daily-reports", icon: ClipboardList },
      { label: "Offers & Promotions", href: "/promotions", icon: Tag, permission: "manage_promotions" },
      { label: "Reports", href: "/reports", icon: BarChart3, permission: "view_reports" },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Users & Roles", href: "/admin/users", icon: ShieldCheck, permission: "manage_users" },
      { label: "Audit Log", href: "/admin/audit-log", icon: ScrollText, permission: "view_audit_logs" },
    ],
  },
];

/** Hide menu items the user isn't allowed to use (the backend must still enforce this). */
export function filterNav(groups: NavGroup[], permissions: Permission[] | "*"): NavGroup[] {
  if (permissions === "*") return groups;
  return groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || permissions.includes(i.permission)) }))
    .filter((g) => g.items.length > 0);
}
