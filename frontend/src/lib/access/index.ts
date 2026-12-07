/**
 * Access control catalog: every module, its sub-tabs ("areas") and the actions each one has.
 * ONE place drives the sidebar, the module tabs, the page guard, the Roles & permissions matrix and
 * the Add / Edit / Delete / Approve buttons. Keep it in sync with the Django backend, which is the source of truth.
 *
 * A permission is "<area id>.<action>", e.g. "stock.products.delete". Safe in the browser and on the server.
 */

export const ACTIONS = ["view", "add", "edit", "delete", "approve"] as const;
export type Action = (typeof ACTIONS)[number];

export const ACTION_LABELS: Record<Action, string> = {
  view: "View",
  add: "Add",
  edit: "Edit",
  delete: "Delete",
  approve: "Approve",
};

interface AreaDef {
  readonly id: string;
  readonly label: string;
  /** The sub-tab's URL. Pages below it (details, /new, /edit) belong to it too. */
  readonly href: string;
  readonly actions: readonly Action[];
  /** What "approve" means here, when it isn't plain approving */
  readonly approveLabel?: string;
  /** Short note shown under the area in the Roles & permissions matrix */
  readonly hint?: string;
  /** A card on the module's page (e.g. a dashboard panel), not a sub-tab with its own URL */
  readonly card?: boolean;
  /**
   * Part of another area's pages (e.g. the Documents of a shop), not a sub-tab with its own URL.
   * Ticking any box here also ticks View on that area, because the documents are shown on its pages.
   */
  readonly partOf?: string;
}

/** Documents attached to records: see them, upload more, delete them. */
const DOCS: readonly Action[] = ["view", "add", "delete"];

interface ModuleDef {
  readonly label: string;
  readonly href: string;
  readonly areas: readonly AreaDef[];
}

const ALL: readonly Action[] = ["view", "add", "edit", "delete"];

/** In sidebar order. */
export const ACCESS_MODULES = [
  {
    label: "Dashboard",
    href: "/dashboard",
    // The dashboard's cards: each role sees only the ones ticked
    areas: [
      { id: "dashboard.sales", label: "Sales summary", href: "/dashboard", actions: ["view"], card: true },
      { id: "dashboard.shops", label: "Shops", href: "/dashboard", actions: ["view"], card: true },
      { id: "dashboard.attention", label: "Needs attention", href: "/dashboard", actions: ["view"], card: true },
      { id: "dashboard.modules", label: "Module summary", href: "/dashboard", actions: ["view"], card: true },
      { id: "dashboard.calendar", label: "Calendar", href: "/dashboard", actions: ["view"], card: true },
      { id: "dashboard.notes", label: "My notes", href: "/dashboard", actions: ALL, card: true },
    ],
  },
  {
    label: "Shop Management",
    href: "/shops",
    areas: [
      { id: "shops", label: "Businesses & shops", href: "/shops", actions: ALL },
      { id: "shops.documents", label: "Shop documents", href: "/shops", actions: DOCS, partOf: "shops", hint: "Registration, lease, certificates" },
    ],
  },
  {
    label: "Sales Management",
    href: "/sales",
    areas: [
      // Bills are never edited, only voided (Delete) and reviewed (Approve)
      { id: "sales.records", label: "Sales records", href: "/sales", actions: ["view", "add", "delete", "approve"], approveLabel: "Review bills" },
      { id: "sales.dailyReports", label: "Daily reports", href: "/sales/daily-reports", actions: ALL },
      { id: "sales.review", label: "Manager review", href: "/sales/daily-reports/review", actions: ["view", "approve"], approveLabel: "Review / reject reports" },
      // Add = "Add delivery" button, Edit = a row's pencil. Both open the same drawer.
      { id: "sales.delivery", label: "Delivery platforms", href: "/sales/delivery-platforms", actions: ["view", "add", "edit"] },
      { id: "sales.documents", label: "Daily report attachments", href: "/sales/daily-reports", actions: DOCS, partOf: "sales.dailyReports", hint: "Cash count photos, receipts" },
    ],
  },
  {
    label: "Stock Management",
    href: "/stock",
    areas: [
      { id: "stock.products", label: "Products", href: "/stock/products", actions: ALL },
      { id: "stock.barcodes", label: "Barcodes", href: "/stock/barcodes", actions: ALL },
      { id: "stock.adjustments", label: "Stock adjustments", href: "/stock/adjustments", actions: ["view", "add"] },
      { id: "stock.movements", label: "Movement history & alerts", href: "/stock/movements", actions: ["view"] },
    ],
  },
  {
    label: "Suppliers",
    href: "/suppliers",
    areas: [
      { id: "suppliers.list", label: "Suppliers", href: "/suppliers", actions: ["view", "add", "edit"] },
      { id: "suppliers.purchases", label: "Purchase orders", href: "/suppliers/purchases", actions: ["view", "add", "edit"] },
      { id: "suppliers.payments", label: "Payments", href: "/suppliers/payments", actions: ["view", "add"] },
      { id: "suppliers.documents", label: "Supplier documents", href: "/suppliers", actions: DOCS, partOf: "suppliers.list", hint: "Registration, price lists, agreements, payment slips" },
    ],
  },
  {
    label: "Expenses",
    href: "/expenses",
    areas: [
      { id: "expenses.list", label: "Expense list", href: "/expenses", actions: ALL },
      { id: "expenses.categories", label: "Expense categories", href: "/expenses/categories", actions: ALL },
      { id: "expenses.documents", label: "Receipts & documents", href: "/expenses", actions: DOCS, partOf: "expenses.list" },
    ],
  },
  {
    label: "Staff",
    href: "/staff",
    areas: [
      { id: "staff.list", label: "Staff list", href: "/staff", actions: ALL },
      { id: "staff.branches", label: "Branch assignments", href: "/staff/branches", actions: ["view", "add", "edit"] },
      { id: "staff.history", label: "Employment history", href: "/staff/history", actions: ["view"] },
      { id: "staff.documents", label: "Staff documents", href: "/staff", actions: DOCS, partOf: "staff.list", hint: "NIC copies, CVs, appointment letters" },
    ],
  },
  {
    label: "Staff Attendance",
    href: "/attendance",
    areas: [
      { id: "attendance.daily", label: "Daily attendance", href: "/attendance", actions: ["view", "add", "edit"] },
      { id: "attendance.rota", label: "Weekly rota", href: "/attendance/rota", actions: ["view", "add", "edit"] },
      { id: "attendance.history", label: "Attendance history", href: "/attendance/history", actions: ["view"] },
      { id: "attendance.overtime", label: "Overtime", href: "/attendance/overtime", actions: ["view"] },
      { id: "attendance.holidays", label: "Staff leave", href: "/attendance/holidays", actions: ["view", "add", "delete", "approve"], approveLabel: "Approve leave" },
      { id: "attendance.companyHolidays", label: "Company holidays", href: "/attendance/company-holidays", actions: ALL },
      { id: "attendance.approvals", label: "Hours approval", href: "/attendance/approvals", actions: ["view", "approve"], approveLabel: "Approve hours" },
      { id: "attendance.wages", label: "Wage reports", href: "/attendance/wages", actions: ["view", "approve"], approveLabel: "Approve wages" },
    ],
  },
  {
    label: "Offers & Promotions",
    href: "/promotions",
    areas: [
      { id: "promotions.list", label: "Promotions", href: "/promotions", actions: ALL },
      { id: "promotions.performance", label: "Promotion performance", href: "/promotions/performance", actions: ["view"] },
      { id: "promotions.documents", label: "Promotion documents", href: "/promotions", actions: DOCS, partOf: "promotions.list" },
    ],
  },
  {
    label: "Property Management",
    href: "/property",
    areas: [
      { id: "property.assets", label: "Assets", href: "/property", actions: ALL },
      { id: "property.maintenance", label: "Maintenance", href: "/property/maintenance", actions: ALL },
      { id: "property.waste", label: "Waste collection", href: "/property/waste", actions: ALL },
      { id: "property.licences", label: "Licences", href: "/property/licences", actions: ALL },
      // Not tied to one tab: asset manuals are on Assets, licence copies on Licences
      { id: "property.documents", label: "Property documents", href: "/property", actions: DOCS, card: true, hint: "Asset manuals, warranties, licence copies" },
    ],
  },
  {
    label: "Reports",
    href: "/reports",
    areas: [
      {
        id: "reports",
        label: "All reports",
        href: "/reports",
        actions: ["view"],
        // See REPORTS in @/lib/analytics
        hint: "Expense, supplier, staff cost, maintenance and licence reports also need View on that module",
      },
    ],
  },
  {
    label: "Users & Roles",
    href: "/users",
    areas: [
      { id: "users.users", label: "Users", href: "/users", actions: ALL },
      { id: "users.roles", label: "Roles & permissions", href: "/users/roles", actions: ALL },
    ],
  },
  {
    label: "Password Wallet",
    href: "/passwords",
    // View = see the list (names, usernames, websites). Seeing a password itself is separate: Approve.
    areas: [
      {
        id: "passwords",
        label: "Password wallet",
        href: "/passwords",
        actions: ["view", "add", "edit", "delete", "approve"],
        approveLabel: "Show & copy passwords",
      },
    ],
  },
  {
    label: "Audit Log",
    href: "/users/audit",
    areas: [{ id: "audit", label: "Audit log", href: "/users/audit", actions: ["view"] }],
  },
  {
    label: "Settings",
    href: "/settings",
    areas: [{ id: "settings", label: "System settings", href: "/settings", actions: ["view", "edit"] }],
  },
] as const satisfies readonly ModuleDef[];

export type AccessModule = (typeof ACCESS_MODULES)[number];
export type AreaId = AccessModule["areas"][number]["id"];
export type Permission = `${AreaId}.${Action}`;
export type Area = AreaDef & { id: AreaId; module: string };

export const AREAS: Area[] = ACCESS_MODULES.flatMap((m) =>
  (m.areas as readonly AreaDef[]).map((a) => ({ ...a, id: a.id as AreaId, module: m.label })),
);

export const perm = (area: AreaId, action: Action) => `${area}.${action}` as Permission;

/** Every valid permission, in catalog order. */
export const ALL_PERMISSIONS: Permission[] = AREAS.flatMap((a) => a.actions.map((x) => perm(a.id, x)));
const VALID = new Set<string>(ALL_PERMISSIONS);
export const isPermission = (p: string): p is Permission => VALID.has(p);

export function splitPermission(p: Permission): { area: Area; action: Action } {
  const i = p.lastIndexOf(".");
  return { area: AREAS.find((a) => a.id === p.slice(0, i))!, action: p.slice(i + 1) as Action };
}

/** "Stock Management › Products: Delete" */
export function permissionLabel(p: Permission): string {
  const { area, action } = splitPermission(p);
  const prefix = area.label === area.module ? area.module : `${area.module} › ${area.label}`;
  return `${prefix}: ${action === "approve" && area.approveLabel ? area.approveLabel : ACTION_LABELS[action]}`;
}

/**
 * Cleans a permission list: drops unknown keys, keeps catalog order, and adds "view"
 * wherever add / edit / delete / approve is given (you can't edit what you can't see).
 */
export function normalizePermissions(list: readonly string[]): Permission[] {
  const set = new Set(list.filter(isPermission));
  for (const p of [...set]) {
    const { area, action } = splitPermission(p);
    if (action !== "view") set.add(perm(area.id, "view"));
    // Documents are shown on their area's pages, so that area must be visible too
    if (area.partOf) set.add(perm(area.partOf as AreaId, "view"));
  }
  return ALL_PERMISSIONS.filter((p) => set.has(p));
}

/** Every permission of the areas whose id starts with `prefix` ("stock" → all stock areas), optionally only some actions. */
export function grantAll(prefix: string, actions: readonly Action[] = ACTIONS): Permission[] {
  return AREAS.filter((a) => a.id === prefix || a.id.startsWith(`${prefix}.`)).flatMap((a) =>
    a.actions.filter((x) => actions.includes(x)).map((x) => perm(a.id, x)),
  );
}

/** The area a URL belongs to: the longest matching sub-tab href ("/sales/daily-reports/r12" → Daily reports). */
export function areaForPath(pathname: string): Area | undefined {
  // Cards share their module's URL; that URL opens when any card is visible (see canOpenPath)
  return AREAS.filter((a) => !a.card && !a.partOf).filter((a) => pathname === a.href || pathname.startsWith(`${a.href}/`)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
}

/** What a URL needs: "…/new" pages need Add, "…/edit" pages need Edit, everything else View. */
export function actionForPath(pathname: string): Action {
  const parts = pathname.split("/");
  if (parts.includes("new")) return "add";
  if (parts.includes("edit")) return "edit";
  return "view";
}

type Grant = readonly Permission[] | "*";

export function hasPermission(granted: Grant, p: Permission): boolean {
  return granted === "*" || granted.includes(p);
}

/** Can the user open this URL? URLs outside the catalog (profile, home) are open to everyone signed in. */
export function canOpenPath(granted: Grant, pathname: string): boolean {
  const area = areaForPath(pathname);
  if (!area) {
    // A module's own URL with no sub-tab of its own (e.g. /stock): any visible sub-tab will do
    const mod = ACCESS_MODULES.find((m) => pathname === m.href);
    return !mod || (mod.areas as readonly AreaDef[]).some((a) => hasPermission(granted, perm(a.id as AreaId, "view")));
  }
  const action = actionForPath(pathname);
  return hasPermission(granted, perm(area.id, area.actions.includes(action) ? action : "view"));
}

/** Where a module's sidebar link should go: its first sub-tab the user can see. */
export function firstVisibleHref(granted: Grant, moduleHref: string): string | null {
  const mod = ACCESS_MODULES.find((m) => m.href === moduleHref);
  if (!mod) return moduleHref;
  const area = (mod.areas as readonly AreaDef[]).find(
    (a) => !a.partOf && hasPermission(granted, perm(a.id as AreaId, "view")),
  );
  return area ? (area.card ? mod.href : area.href) : null;
}
