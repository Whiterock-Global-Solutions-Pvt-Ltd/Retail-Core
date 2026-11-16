"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Business, CurrentUser, Permission, Shop } from "@/types";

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
  can: (permission: Permission) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

interface AppProviderProps {
  user: CurrentUser;
  businesses: Business[];
  shops: Shop[];
  children: ReactNode;
}

/**
 * Holds the signed-in user and the Business / Shop scope chosen in the top bar.
 * Pages read it with `useApp()` and pass businessId / shopId to the API.
 */
export function AppProvider({ user, businesses, shops, children }: AppProviderProps) {
  const [businessId, setBusinessIdState] = useState("all");
  const [shopId, setShopId] = useState("all");

  const value = useMemo<AppContextValue>(() => {
    const visibleShops = businessId === "all" ? shops : shops.filter((s) => s.businessId === businessId);
    return {
      user,
      businesses,
      shops,
      businessId,
      shopId,
      setBusinessId: (id) => {
        setBusinessIdState(id);
        setShopId("all");
      },
      setShopId,
      visibleShops,
      can: (p) => user.permissions === "*" || user.permissions.includes(p),
    };
  }, [user, businesses, shops, businessId, shopId]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
