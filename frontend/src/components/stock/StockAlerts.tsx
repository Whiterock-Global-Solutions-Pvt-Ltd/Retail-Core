"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { cn } from "@/lib/utils";
import { formatQty, stockStatus } from "@/lib/stock";
import type { Business, Shop } from "@/types";
import type { Product, StockStatus } from "@/types/index";
import { StockStatusBadge } from "./StockBadge";
import { StockNav } from "./StockNav";

const ORDER: Record<StockStatus, number> = { "Out of stock": 0, "Low stock": 1, "Reorder level": 2, "In stock": 3 };

/**
 * The Stock tabs with a "Stock alerts" button showing how many products need attention.
 * Clicking it opens the list in a drawer on the right.
 */
export function StockAlerts({
  products,
  shops,
}: {
  products: Product[];
  businesses: Business[];
  shops: Shop[];
}) {
  const [open, setOpen] = useState(false);
  const shopName = (shopId: string) => shops.find((shop) => shop.id === shopId)?.name ?? "Unknown shop";
  const alerts = products
    .filter((p) => p.active && stockStatus(p) !== "In stock")
    .sort(
      (a, b) =>
        ORDER[stockStatus(a)] - ORDER[stockStatus(b)] ||
        a.quantity / (a.reorderLevel || 1) - b.quantity / (b.reorderLevel || 1),
    );
  const outOfStock = alerts.filter((p) => stockStatus(p) === "Out of stock").length;

  return (
    <>
      <StockNav
        actions={
          <Button
            variant="secondary"
            icon={<Bell className="size-4" aria-hidden="true" />}
            onClick={() => setOpen(true)}
            aria-label={`Stock alerts, ${alerts.length} product${alerts.length === 1 ? "" : "s"} need attention`}
          >
            Stock alerts
            {alerts.length > 0 && (
              <span
                className={cn(
                  "ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white",
                  outOfStock ? "bg-red-600" : "bg-amber-500",
                )}
              >
                {alerts.length}
              </span>
            )}
          </Button>
        }
      />

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Stock alerts"
        description={
          alerts.length
            ? `${alerts.length} product${alerts.length === 1 ? "" : "s"} need attention · click one to adjust its stock`
            : "All products are above their reorder level"
        }
      >
        {alerts.length === 0 ? (
          <p className="m-0 flex items-center gap-2 text-sm text-green-800">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Nothing needs restocking right now.
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {alerts.map((p) => {
              const status = stockStatus(p);
              return (
                <li key={p.id}>
                  <Link
                    href={`/stock/adjustments?product=${p.id}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3.5 py-3 text-gray-900 no-underline hover:bg-gray-50"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke={status === "Out of stock" ? "#B42318" : "#B54708"}
                        strokeWidth="2"
                        strokeLinecap="round"
                        aria-hidden="true"
                        className="flex-none"
                      >
                        <path d="M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
                      </svg>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{p.name}</span>
                        <span className="block text-xs text-muted">
                          {shopName(p.shopId)} · {formatQty(p.quantity)} left
                          {status !== "Out of stock" && `, reorder at ${formatQty(p.reorderLevel)}`}
                        </span>
                      </span>
                    </span>
                    <StockStatusBadge status={status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Drawer>
    </>
  );
}