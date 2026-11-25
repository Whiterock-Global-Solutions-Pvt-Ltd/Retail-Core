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
import { firstVisibleHref } from "@/lib/access";
import { getCalendarEvents } from "@/lib/dashboard/calendar";
import { getMyNotes } from "@/lib/dashboard/notes";
import { CalendarCard } from "@/components/dashboard/CalendarCard";
import { NotesCard } from "@/components/dashboard/NotesCard";
import { DashboardGrid, type DashboardCardDef } from "@/components/dashboard/DashboardGrid";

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
 * Dashboard: the cards the role may see (Roles & permissions › Dashboard), on a 12-column grid.
 * Default layout: Sales summary | Shops, My notes | Module summary, Calendar | Needs attention.
 * Each user can rearrange, resize and hide cards with "Customize" (see DashboardGrid).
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

  // Which dashboard cards this role sees (Roles & permissions › Dashboard)
  const showSales = can("dashboard.sales.view") && can("sales.records.view");
  const showShops = can("dashboard.shops.view");
  const showAttention = can("dashboard.attention.view");
  const showModules = can("dashboard.modules.view");
  const showCalendar = can("dashboard.calendar.view");
  const showNotes = can("dashboard.notes.view");
  const [events, notes] = await Promise.all([
    showCalendar ? getCalendarEvents(user, scope, mockShops) : [],
    showNotes ? getMyNotes() : [],
  ]);
  const shop = picked?.name ?? "All shops";
  const latest = formatDay(d.latestDay);

  // Each card the role may see, with its default size (Customize lets each user change order, size and visibility)
  const cards: DashboardCardDef[] = [];
  if (showSales)
    cards.push({
      id: "sales",
      title: "Sales summary",
      width: 7,
      height: "auto",
      node: (
        <Panel title="Sales summary" subtitle="LKR · saved records only" link={{ href: "/reports/daily-sales", label: "Daily sales report" }} className="h-full">
          <SalesSummary periods={d.sales} />
        </Panel>
      ),
    });
  if (showShops)
    cards.push({
      id: "shops",
      title: "Shops",
      width: 5,
      height: "auto",
      node: (
        <Panel title="Shops" subtitle={`sales this month · report for ${latest}`} link={{ href: "/reports/shop-comparison", label: "Shop comparison" }} className="h-full">
          <ShopTable shops={d.shops} />
        </Panel>
      ),
    });
  if (showNotes)
    cards.push({
      id: "notes",
      title: "My notes",
      width: 5,
      height: "m",
      node: (
        // Draws its own panel, with "Add note" in the title row
        <NotesCard initialNotes={notes} />
      ),
    });
  if (showModules)
    cards.push({
      id: "modules",
      title: "Module summary",
      width: 7,
      height: "m",
      node: (
        <Panel title="Module summary" className="h-full">
          <ModuleSummaryList modules={d.modules} linkFor={(item) => firstVisibleHref(user.permissions, item.href)} />
        </Panel>
      ),
    });
  if (showCalendar)
    cards.push({
      id: "calendar",
      title: "Calendar",
      width: 7,
      height: "auto",
      node: (
        <Panel title="Calendar" subtitle="leave, licences, pick-ups, promotions, payments" className="h-full">
          <CalendarCard events={events} />
        </Panel>
      ),
    });

  if (showAttention)
    cards.push({
      id: "attention",
      title: "Needs attention",
      width: 5,
      height: "m",
      node: (
        <Panel title="Needs attention" subtitle={`${d.attention.length} item${d.attention.length === 1 ? "" : "s"}`} className="h-full">
          <AttentionList items={d.attention} />
        </Panel>
      ),
    });
  return (
    <DashboardGrid
      cards={cards}
      intro={
        <p className="m-0 text-[13px] text-muted">
          {greeting()}, {user.fullName.split(" ")[0]} · {shop} · figures up to{" "}
          <strong className="font-semibold text-ink-2">{latest}</strong>, the latest day with sales entered
        </p>
      }
    />
  );
}
