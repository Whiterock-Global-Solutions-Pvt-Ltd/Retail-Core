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
      ["Movement ID", "Product", "Business", "Shop", "Type", "Previous", "Changed", "New", "Reference", "Updated by", "Date & time"],
      ...filtered.map((m) => {
        const shop = shops.find((s) => s.id === m.shopId);
        return [
          m.id,
          productName(m.productId),
          shop ? lookup.businessName(shop.businessId) : "",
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
          options={[{ value: "", label: "All shops" }, ...shops.map((s) => ({ value: s.id, label: lookup.shopLabel(s.id) }))]}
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

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] border-collapse text-sm">
          <thead>
            <HeadRow>
              <Th>Movement ID</Th>
              <Th>Product</Th>
              <Th>Business / Shop</Th>
              <Th>Type</Th>
              <Th right>Previous</Th>
              <Th right>Changed</Th>
              <Th right>New</Th>
              <Th>Reference</Th>
              <Th>Updated by</Th>
              <Th>Date &amp; time</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={10}>No stock movements match these filters.</EmptyRow>
            ) : (
              slice.map((m) => (
                <tr key={m.id} className="border-t border-gray-100 tabular-nums">
                  <td className="whitespace-nowrap p-3.5 font-semibold">{m.id}</td>
                  <td className="p-3.5">
                    <Link href={`/stock/products/${m.productId}`} className="text-gray-900 no-underline hover:underline">
                      {productName(m.productId)}
                    </Link>
                  </td>
                  <td className="p-3.5">{lookup.shopName(m.shopId)}</td>
                  <td className="p-3.5">
                    <Pill tone={TYPE_TONE[m.type]}>{m.type}</Pill>
                  </td>
                  <td className="p-3.5 text-right">{m.previous}</td>
                  <td className={cn("p-3.5 text-right font-semibold", m.change > 0 ? "text-green-700" : "text-red-700")}>
                    {formatChange(m.change)}
                  </td>
                  <td className="p-3.5 text-right font-semibold">{m.newQuantity}</td>
                  <td className="p-3.5 font-mono text-xs">{m.reference}</td>
                  <td className="p-3.5">{m.by}</td>
                  <td className="whitespace-nowrap p-3.5">{formatDateTime(m.at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
    </Card>
  );
}