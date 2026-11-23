"use client";

import { createContext, useContext, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Business, CurrentUser, Permission, Shop } from "@/types";
import type { AppNotification } from "@/lib/notifications";
import { ALL_SCOPE, SCOPE_COOKIE, serializeScope, type Scope } from "@/lib/scope";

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
      can: (p) => user.permissions === "*" || user.permissions.includes(p),
    };
  }, [user, businesses, shops, scope, scopeChanging, notifications, alertSound, router]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
