import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatQty, stockStatus } from "@/lib/stock";
import type { Business, Shop } from "@/types";
import type { Product, StockStatus } from "@/types/index";
import { StockStatusBadge } from "./StockBadge";

const ORDER: Record<StockStatus, number> = { "Out of stock": 0, "Low stock": 1, "Reorder level": 2, "In stock": 3 };

/** Active products that are out of stock, low, or at their reorder level. */
export function StockAlerts({
  products,
  businesses,
  shops,
  limit = 8,
}: {
  products: Product[];
  businesses: Business[];
  shops: Shop[];
  limit?: number;
}) {
  const shopName = (shopId: string) => shops.find((shop) => shop.id === shopId)?.name ?? "Unknown shop";
  const alerts = products
    .filter((p) => p.active && stockStatus(p) !== "In stock")
    .sort(
      (a, b) =>
        ORDER[stockStatus(a)] - ORDER[stockStatus(b)] ||
        a.quantity / (a.reorderLevel || 1) - b.quantity / (b.reorderLevel || 1),
    );

  return (
    <Card>
      <CardHeader
        title="Stock alerts"
        description={
          alerts.length
            ? `${alerts.length} product${alerts.length === 1 ? "" : "s"} need attention`
            : "All products are above their reorder level"
        }
      />
      {alerts.length > 0 && (
        <ul className="m-0 grid list-none gap-2.5 p-0 md:grid-cols-2">
          {alerts.slice(0, limit).map((p) => {
            const status = stockStatus(p);
            return (
              <li key={p.id}>
                <Link
                  href={`/stock/adjustments?product=${p.id}`}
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
      {alerts.length > limit && (
        <p className="mb-0 mt-3 text-[13px] text-muted">
          +{alerts.length - limit} more —{" "}
          <Link href="/stock/products" className="font-medium text-brand">
            see all products
          </Link>
        </p>
      )}
    </Card>
  );
}