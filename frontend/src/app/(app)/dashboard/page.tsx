import { Suspense } from "react";
import type { Metadata } from "next";
import { ClipboardList, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import {
  AttentionList,
  ModuleSummaryList,
  Panel,
  SalesSummary,
  ShopTable,
} from "@/components/dashboard/DashboardParts";
import { buildDashboard } from "@/lib/dashboard";
import { formatDay } from "@/lib/dates";
import { getScope } from "@/lib/scope-server";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";
import type { Permission } from "@/types";

export const metadata: Metadata = { title: "Dashboard" };

/** The scope cookie is read per request, so the content streams in (Cache Components). */
export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading dashboard" />}>
      <DashboardContent />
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
async function DashboardContent() {
  // TODO: replace mockUser / mockShops / mockBusinesses with the signed-in user and their shops from the API.
  const user = mockUser;
  const scope = await getScope();
  const d = await buildDashboard(user, scope, mockShops, mockBusinesses);
  const can = (p?: Permission) => !p || user.permissions === "*" || user.permissions.includes(p);

  const business = mockBusinesses.find((b) => b.id === scope.businessId)?.name ?? "All businesses";
  const shop = mockShops.find((s) => s.id === scope.shopId)?.name ?? "All shops";
  const latest = formatDay(d.latestDay);

  return (
    // 120px = top bar (64) + the main area's top padding (28) + what's left of its bottom padding (48 − 24) + 4px spare.
    <div className="flex flex-col gap-4 xl:-mb-6 xl:h-[calc(100dvh-120px)] xl:min-h-[600px]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold leading-tight">Dashboard</h1>
          <p className="text-[13px] text-muted">
            {greeting()}, {user.fullName.split(" ")[0]} · {business} · {shop} · figures up to{" "}
            <strong className="font-semibold text-ink-2">{latest}</strong>, the latest day with sales entered
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {can("manage_sales") && (
            <Button href="/sales/new" icon={<Plus className="size-4" aria-hidden="true" />}>
              Add daily sales
            </Button>
          )}
          <Button
            href="/daily-reports/new"
            variant="secondary"
            icon={<ClipboardList className="size-4" aria-hidden="true" />}
          >
            Submit daily report
          </Button>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {can("manage_sales") && (
          <Panel
            title="Sales summary"
            subtitle="LKR · excludes rejected"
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