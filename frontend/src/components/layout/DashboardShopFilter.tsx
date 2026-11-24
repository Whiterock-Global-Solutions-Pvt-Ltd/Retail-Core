"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";

/**
 * "Business / Shop" filter in the top bar, shown on the dashboard only.
 * It sets ?shop= on the dashboard URL, so it never filters any other page.
 */
export function DashboardShopFilter() {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const { shops } = useApp();
  if (pathname !== "/dashboard") return null;

  const value = params.get("shop") ?? "";
  return (
    <label className="flex h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface pl-3 pr-1 text-xs font-medium text-muted">
      <span className="hidden sm:inline">Business / Shop</span>
      <select
        aria-label="Business / Shop"
        value={shops.some((s) => s.id === value) ? value : ""}
        onChange={(e) => router.push(e.target.value ? `/dashboard?shop=${e.target.value}` : "/dashboard", { scroll: false })}
        className="h-10 max-w-48 bg-transparent pr-1 text-sm font-semibold text-ink outline-none"
      >
        <option value="">All shops</option>
        {shops.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  );
}
