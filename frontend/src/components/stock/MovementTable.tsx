"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { TABLE_PAGE_SIZE, buildLookup, downloadCsv, formatChange, formatDateTime, localDate, todayLocal } from "@/lib/stock";
import type { Business, Shop } from "@/types";
import type { MovementType, Product, StockMovement } from "@/types/index";
import { type BadgeTone, Pill } from "./StockBadge";
import { EmptyRow, FilterSelect, HeadRow, Pager, SearchInput, Th, paginate } from "./table-parts";

const TYPES: MovementType[] = ["Purchase", "Sale", "Adjustment", "Transfer"];
const TYPE_TONE: Record<MovementType, BadgeTone> = {
  Purchase: "green",
  Sale: "blue",
  Return: "green",
  Adjustment: "amber",
  Transfer: "gray",
};

const RANGES = [
  { value: "today", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "all", label: "All time" },
];

function addDays(date: string, amount: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + amount);
  return result.toISOString().slice(0, 10);
}

/** [from, to] as YYYY-MM-DD, inclusive. */
function rangeBounds(range: string): [string, string] | null {
  const today = todayLocal();
  const month = today.slice(0, 7);
  switch (range) {
    case "today":
      return [today, today];
    case "7":
      return [addDays(today, -6), today];
    case "month":
      return [`${month}-01`, today];
    case "last-month": {
      const lastDay = addDays(`${month}-01`, -1);
      return [`${lastDay.slice(0, 7)}-01`, lastDay];
    }
    default:
      return null;
  }
}

interface Filters {
  q: string;
  shopId: string;
  type: "" | MovementType;
  range: string;
}
const EMPTY: Filters = { q: "", shopId: "", type: "", range: "7" };

export function MovementTable({
  movements,
  products,
  businesses,
  shops,
}: {
  movements: StockMovement[];
  products: Product[];
  businesses: Business[];
  shops: Shop[];
}) {
  const lookup = useMemo(() => buildLookup(businesses, shops), [businesses, shops]);
  const productName = useMemo(() => {
    const names = new Map(products.map((p) => [p.id, p.name]));
    return (id: string) => names.get(id) ?? `${id} (deleted)`;
  }, [products]);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const bounds = rangeBounds(filters.range);
    return movements.filter((m) => {
      if (q && ![productName(m.productId), m.reference, m.id].some((v) => v.toLowerCase().includes(q))) return false;
      if (filters.shopId && m.shopId !== filters.shopId) return false;
      if (filters.type && m.type !== filters.type) return false;
      if (bounds) {
        const day = localDate(m.at);
        if (day < bounds[0] || day > bounds[1]) return false;
      }
      return true;
    });
  }, [movements, filters, productName]);

  const { slice, pages, current, summary } = paginate(filtered, page, TABLE_PAGE_SIZE, "movements");

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const exportRows = () =>
    downloadCsv(`stock-movements-${todayLocal()}.csv`, [
      ["Movement ID", "Product", "Shop", "Type", "Previous", "Changed", "New", "Reference", "Updated by", "Date & time"],
      ...filtered.map((m) => {
        return [
          m.id,
          productName(m.productId),
          lookup.shopName(m.shopId),
          m.type,
          m.previous,
          m.change,
          m.newQuantity,
          m.reference,
          m.by,
          formatDateTime(m.at),
        ];
      }),
    ]);

  return (
    <Card>
      <div className="-mx-1 flex flex-wrap items-end gap-3 border-b border-line pb-4">
        <SearchInput value={filters.q} onChange={(v) => set("q", v)} placeholder="Search product or reference" />
        <FilterSelect
          label="Business / Shop"
          value={filters.shopId}
          onChange={(v) => set("shopId", v)}
          options={[{ value: "", label: "All shops" }, ...shops.map((s) => ({ value: s.id, label: s.name }))]}
        />
        <FilterSelect
          label="Movement type"
          value={filters.type}
          onChange={(v) => set("type", v as Filters["type"])}
          options={[{ value: "", label: "All" }, ...TYPES.map((t) => ({ value: t, label: t }))]}
        />
        <FilterSelect label="Date range" value={filters.range} onChange={(v) => set("range", v)} options={RANGES} />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setFilters(EMPTY);
            setPage(1);
          }}
        >
          Clear filters
        </Button>
        <span className="ml-auto">
          <Button variant="secondary" onClick={exportRows}>
            Export
          </Button>
        </span>
      </div>

      {/* Wide screens: compact table, related details stacked in one cell */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <HeadRow>
              <Th>Product / Shop</Th>
              <Th>Type</Th>
              <Th right>Stock change</Th>
              <Th>Reference</Th>
              <Th>When</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={5}>No stock movements match these filters.</EmptyRow>
            ) : (
              slice.map((m) => (
                <tr key={m.id} className="border-t border-gray-100 align-top tabular-nums hover:bg-gray-50/50">
                  <td className="p-3.5">
                    <ProductLink id={m.productId} name={productName(m.productId)} />
                    <span className="text-xs text-muted">{lookup.shopName(m.shopId)}</span>
                  </td>
                  <td className="p-3.5">
                    <Pill tone={TYPE_TONE[m.type]}>{m.type}</Pill>
                  </td>
                  <td className="whitespace-nowrap p-3.5 text-right">
                    <StockChange previous={m.previous} change={m.change} next={m.newQuantity} />
                  </td>
                  <td className="p-3.5">
                    <p className="m-0 font-mono text-xs [overflow-wrap:anywhere]">{m.reference}</p>
                    <p className="m-0 text-xs text-muted">by {m.by}</p>
                  </td>
                  <td className="whitespace-nowrap p-3.5">
                    <p className="m-0">{formatDateTime(m.at)}</p>
                    <p className="m-0 text-xs text-muted">{m.id}</p>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Narrower screens: one card per movement */}
      <ul className="-mx-5 my-0 flex list-none flex-col p-0 lg:hidden">
        {slice.length === 0 ? (
          <li className="p-10 text-center text-sm text-muted">No stock movements match these filters.</li>
        ) : (
          slice.map((m) => (
            <li key={m.id} className="flex flex-col gap-2.5 border-t border-gray-100 px-5 py-4 text-sm tabular-nums first:border-t-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <ProductLink id={m.productId} name={productName(m.productId)} />
                  <span className="text-xs text-muted">{lookup.shopName(m.shopId)}</span>
                </div>
                <Pill tone={TYPE_TONE[m.type]}>{m.type}</Pill>
              </div>
              <StockChange previous={m.previous} change={m.change} next={m.newQuantity} />
              <p className="m-0 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted [overflow-wrap:anywhere]">
                <span className="font-mono">{m.reference}</span>
                <span>by {m.by}</span>
                <span>{formatDateTime(m.at)}</span>
                <span>{m.id}</span>
              </p>
            </li>
          ))
        )}
      </ul>
      <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
    </Card>
  );
}

function ProductLink({ id, name }: { id: string; name: string }) {
  return (
    <Link href={`/stock/products/${id}`} className="block font-medium text-gray-900 no-underline hover:underline">
      {name}
    </Link>
  );
}

/** "12 → 15 (+3)", with the change in green or red. */
function StockChange({ previous, change, next }: { previous: number; change: number; next: number }) {
  return (
    <span>
      <span className="text-muted">{previous} → </span>
      <span className="font-semibold">{next}</span>
      <span className={cn("ml-1.5 text-xs font-semibold", change > 0 ? "text-green-700" : "text-red-700")}>
        ({formatChange(change)})
      </span>
    </span>
  );
}