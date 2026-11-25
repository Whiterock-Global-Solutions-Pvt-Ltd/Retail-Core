"use client";

import { createContext, useContext, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Business, CurrentUser, Permission, Shop } from "@/types";
import type { AppNotification } from "@/lib/notifications";
import { ALL_SCOPE, SCOPE_COOKIE, serializeScope, type Scope } from "@/lib/scope";
import { ACTIONS, canOpenPath, hasPermission, perm, type Action, type AreaId } from "@/lib/access";

/** What the user may do in one sub-tab: { view, add, edit, delete, approve }. */
export type AreaAccess = Record<Action, boolean>;

interface AppContextValue {
  user: CurrentUser;
  businesses: Business[];
  shops: Shop[];
  /** "all" or a business id */
  businessId: string;
  /** "all" or a shop id */
  shopId: string;
  setBusinessId: (id: string) => void;
  setShopId: (id: string) => void;
  /** Shops that belong to the selected business. */
  visibleShops: Shop[];
  /** True while server pages reload for a new scope. */
  scopeChanging: boolean;
  notifications: AppNotification[];
  /** Settings › Notifications › Alert sound */
  alertSound: boolean;
  can: (permission: Permission) => boolean;
  /** access("stock.products").delete → may the user delete products? */
  access: (area: AreaId) => AreaAccess;
  /** May the user open this URL (its sub-tab, or its /new or /edit page)? */
  canOpen: (href: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

interface AppProviderProps {
  user: CurrentUser;
  businesses: Business[];
  shops: Shop[];
  /** Read from the scope cookie on the server, so the top bar shows the saved choice on first paint. */
  initialScope?: Scope;
  notifications?: AppNotification[];
  alertSound?: boolean;
  children: ReactNode;
}

/**
 * Holds the signed-in user and the Business / Shop scope chosen in the top bar.
 * Client pages read it with `useApp()`. The scope is also saved in a cookie
 * (see lib/scope/index.ts) and server pages are refreshed, so they filter by it too.
 */
export function AppProvider({
  user,
  businesses,
  shops,
  initialScope = ALL_SCOPE,
  notifications = [],
  alertSound = true,
  children,
}: AppProviderProps) {
  const router = useRouter();
  const [scope, setScope] = useState<Scope>(initialScope);
  const [scopeChanging, startTransition] = useTransition();

  const value = useMemo<AppContextValue>(() => {
    const apply = (next: Scope) => {
      setScope(next);
      document.cookie = `${SCOPE_COOKIE}=${serializeScope(next)}; path=/; max-age=31536000; samesite=lax`;
      startTransition(() => router.refresh());
    };
    const visibleShops = scope.businessId === "all" ? shops : shops.filter((s) => s.businessId === scope.businessId);
    return {
      user,
      businesses,
      shops,
      businessId: scope.businessId,
      shopId: scope.shopId,
      setBusinessId: (id) => apply({ businessId: id, shopId: "all" }),
      setShopId: (id) => apply({ ...scope, shopId: id }),
      visibleShops,
      scopeChanging,
      notifications,
      alertSound,
      can: (p) => hasPermission(user.permissions, p),
      access: (area) =>
        Object.fromEntries(ACTIONS.map((a) => [a, hasPermission(user.permissions, perm(area, a))])) as AreaAccess,
      canOpen: (href) => canOpenPath(user.permissions, href.split(/[?#]/)[0]),
    };
  }, [user, businesses, shops, scope, scopeChanging, notifications, alertSound, router]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

/**
 * Shows its children only when the user has the permission. For buttons on server-rendered pages:
 *   <Can area="expenses.list" action="add"><Button href="/expenses/new">Add expense</Button></Can>
 */
export function Can({ area, action, children }: { area: AreaId; action: Action; children: ReactNode }) {
  return useApp().access(area)[action] ? <>{children}</> : null;
}

/** Shows its children only when the user may open `href`. For tab links on server-rendered pages. */
export function IfCanOpen({ href, children }: { href: string; children: ReactNode }) {
  return useApp().canOpen(href) ? <>{children}</> : null;
}
