import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Status } from "@/types";

export const metadata: Metadata = { title: "Dashboard" };

// Sample figures — replace with your /api/dashboard response.
const businesses = [
  { name: "Super Mart", sales: 100, expenses: 62, profit: "LKR 1.08M" },
  { name: "Fresh Grocers", sales: 78, expenses: 51, profit: "LKR 0.74M" },
  { name: "Home & Kitchen", sales: 55, expenses: 40, profit: "LKR 0.41M" },
  { name: "Mobile Hub", sales: 34, expenses: 29, profit: "LKR 0.13M" },
];

const reports: { shop: string; by: string; time: string; status: Status }[] = [
  { shop: "Super Mart – Kandy", by: "Nimal P.", time: "6:42 PM", status: "Pending" },
  { shop: "Fresh Grocers – Colombo 05", by: "Anushka R.", time: "6:15 PM", status: "Approved" },
  { shop: "Super Mart – Galle", by: "Kasun D.", time: "5:58 PM", status: "Approved" },
  { shop: "Mobile Hub – Negombo", by: "Dilan S.", time: "5:30 PM", status: "Rejected" },
];

export default function DashboardPage() {
  return (
    <>
      <PageHeader eyebrow="Welcome back" title="Dashboard" actions={<Button href="/sales/new">Add daily sales</Button>} />

      <section aria-labelledby="sales-h" className="flex flex-col gap-3">
        <h2 id="sales-h" className="text-base font-semibold">Sales overview</h2>
        <StatGrid min={170}>
          <StatCard label="Daily sales" value="LKR 248,500" trend={{ value: "8.2%", direction: "up", label: "vs yesterday" }} />
          <StatCard label="Weekly sales" value="LKR 1.62M" trend={{ value: "3.1%", direction: "up", label: "vs last week" }} />
          <StatCard label="Monthly sales" value="LKR 6.84M" trend={{ value: "1.4%", direction: "down", label: "vs last month" }} />
          <StatCard label="Cash sales" value="LKR 3.10M" hint="45% of month" />
          <StatCard label="Card sales" value="LKR 3.21M" hint="47% of month" />
          <StatCard label="Other payments" value="LKR 0.53M" hint="8% of month" />
        </StatGrid>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Business performance" description="Sales vs expenses, this month" />
          <ul className="flex flex-col gap-3.5">
            {businesses.map((b) => (
              <li key={b.name} className="grid grid-cols-[130px_1fr_100px] items-center gap-3">
                <span className="text-sm font-medium">{b.name}</span>
                <span className="flex flex-col gap-1" aria-label={`Sales ${b.sales}%, expenses ${b.expenses}% of top business`}>
                  <span className="h-2.5 rounded-full bg-brand" style={{ width: `${b.sales}%` }} />
                  <span className="h-2.5 rounded-full bg-amber-500" style={{ width: `${b.expenses}%` }} />
                </span>
                <span className="text-right text-[13px] font-semibold">{b.profit}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Recently submitted daily reports" action={<Button href="/daily-reports" variant="ghost" size="sm">View all</Button>} />
          <ul>
            {reports.map((r) => (
              <li key={r.shop} className="flex items-center justify-between gap-3 border-t border-gray-100 py-2.5">
                <div>
                  <p className="text-sm font-medium">{r.shop}</p>
                  <p className="text-xs text-muted">{r.by} · {r.time}</p>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <StatGrid min={200}>
        <StatCard label="Low stock products" value="37" tone="warning" />
        <StatCard label="Out of stock" value="9" tone="danger" />
        <StatCard label="Staff present today" value="42 / 48" tone="success" />
        <StatCard label="Active promotions" value="6" />
      </StatGrid>
    </>
  );
}
