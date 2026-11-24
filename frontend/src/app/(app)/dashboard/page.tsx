import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import {
  AttentionList,
  ModuleSummaryList,
  Panel,
  SalesSummary,
  ShopTable,
} from "@/components/dashboard/DashboardParts";
import { buildDashboard } from "@/lib/dashboard";
import { formatDay } from "@/lib/utils/dates";
import { ALL_SCOPE, type Scope } from "@/lib/scope";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";
import type { Permission } from "@/types";

export const metadata: Metadata = { title: "Dashboard" };

type Props = { searchParams: Promise<{ shop?: string }> };

/** The shop filter (?shop=) is read per request, so the content streams in (Cache Components). */
export default function DashboardPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Colombo" }).format(new Date()),
  );
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/**
 * One-screen dashboard. On desktop (xl and up) it fills the window below the top bar:
 *   row 1: Sales summary | Shops
 *   row 2: Needs attention | Module summary   (these two scroll inside if the window is short)
 * On smaller screens the panels simply stack.
 */
async function DashboardContent({ searchParams }: Props) {
  // TODO: replace mockUser / mockShops / mockBusinesses with the signed-in user and their shops from the API.
  const user = mockUser;
  // The Business / Shop filter in the top bar (dashboard only) puts the shop in the URL, e.g. /dashboard?shop=SHP-KAN-001
  const { shop: shopParam } = await searchParams;
  const picked = mockShops.find((s) => s.id === shopParam);
  const scope: Scope = picked ? { businessId: picked.businessId, shopId: picked.id } : ALL_SCOPE;
  const d = await buildDashboard(user, scope, mockShops, mockBusinesses);
  const can = (p?: Permission) => !p || user.permissions === "*" || user.permissions.includes(p);

  const shop = picked?.name ?? "All shops";
  const latest = formatDay(d.latestDay);

  return (
    // 94px = top bar's top gap (8) + top bar (~66) + the main area's top padding (12)
    // + what's left of its bottom padding (24 − 24 = 0) + 8px spare.
    <div className="flex flex-col gap-4 xl:-mb-6 xl:h-[calc(100dvh-94px)] xl:min-h-[600px]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted">
            {greeting()}, {user.fullName.split(" ")[0]} · {shop} · figures up to{" "}
            <strong className="font-semibold text-ink-2">{latest}</strong>, the latest day with sales entered
          </p>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {can("manage_sales") && (
          <Panel
            title="Sales summary"
            subtitle="LKR · saved records only"
            link={{ href: "/reports/daily-sales", label: "Daily sales report" }}
          >
            <SalesSummary periods={d.sales} />
          </Panel>
        )}
        <Panel
          title="Shops"
          subtitle={`sales this month · report for ${latest}`}
          link={{ href: "/reports/shop-comparison", label: "Shop comparison" }}
        >
          <ShopTable shops={d.shops} />
        </Panel>
      </div>

      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel title="Needs attention" subtitle={`${d.attention.length} item${d.attention.length === 1 ? "" : "s"}`}>
          <AttentionList items={d.attention} />
        </Panel>
        <Panel title="Module summary">
          <ModuleSummaryList modules={d.modules} allowed={(item) => can(item.permission)} />
        </Panel>
      </div>
    </div>
  );
}