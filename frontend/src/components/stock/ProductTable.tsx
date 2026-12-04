"use client";

import { CardField } from "@/components/ui/CardField";
import { useMemo, useState } from "react";
import Link from "next/link";
import { rowLinkClass, useRowLink } from "@/components/ui/useRowLink";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
  CATEGORIES,
  buildLookup,
  PRODUCT_PAGE_SIZE,
  STOCK_STATUSES,
  downloadCsv,
  formatMoney,
  formatQty,
  stockStatus,
  todayLocal,
} from "@/lib/stock";
import type { Business, Shop } from "@/types";
import type { Product, StockStatus } from "@/types/index";
import { DeleteProductButton } from "./DeleteProductButton";
import { Pill, StockStatusBadge } from "./StockBadge";
import {
  EmptyRow,
  FilterSelect,
  HeadRow,
  IconLink,
  Pager,
  PencilIcon,
  SearchInput,
  Th,
  paginate,
} from "./table-parts";

import { useApp } from "@/components/providers/AppProvider";
interface Filters {
  q: string;
  category: string;
  shopId: string;
  status: "" | StockStatus | "Inactive" | "restock";
}
const EMPTY: Filters = { q: "", category: "", shopId: "", status: "" };

/** The Stock status filter. "restock" = active products that are out of stock, low or at the reorder level. */
export type ProductStatusFilter = Filters["status"];

export function ProductTable({
  products,
  businesses,
  shops,
  initialStatus = "",
}: {
  products: Product[];
  businesses: Business[];
  shops: Shop[];
  initialStatus?: Filters["status"];
}) {
  const openRow = useRowLink();
  const lookup = useMemo(() => buildLookup(businesses, shops), [businesses, shops]);
  const [filters, setFilters] = useState<Filters>({ ...EMPTY, status: initialStatus });
  const [page, setPage] = useState(1);

  const categories = useMemo(
    () => Array.from(new Set([...CATEGORIES, ...products.map((p) => p.category)])).sort(),
    [products],
  );

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return products
      .filter((p) => {
        if (q && ![p.name, p.code, p.barcode ?? "", p.id].some((v) => v.toLowerCase().includes(q))) return false;
        if (filters.category && p.category !== filters.category) return false;
        if (filters.shopId && p.shopId !== filters.shopId) return false;
        if (filters.status === "Inactive") return !p.active;
        if (filters.status === "restock") return p.active && stockStatus(p) !== "In stock";
        if (filters.status && stockStatus(p) !== filters.status) return false;
        return true;
      })
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [products, filters]);

  const { slice, pages, current, summary } = paginate(filtered, page, PRODUCT_PAGE_SIZE, "products");

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const exportRows = () =>
    downloadCsv(`products-${todayLocal()}.csv`, [
      ["Product ID", "Code", "Name", "Barcode", "Category", "Unit", "Purchase", "Selling", "Available", "Reorder", "Shop", "Status", "Active"],
      ...filtered.map((p) => [
        p.id,
        p.code,
        p.name,
        p.barcode ?? "",
        p.category,
        p.unit,
        p.purchasePrice,
        p.sellingPrice,
        p.quantity,
        p.reorderLevel,
        lookup.shopName(p.shopId),
        stockStatus(p),
        p.active ? "Yes" : "No",
      ]),
    ]);

  return (
    <Card>
      <div className="-mx-1 flex flex-wrap items-end gap-3 border-b border-line pb-4">
        <SearchInput value={filters.q} onChange={(v) => set("q", v)} placeholder="Search by name, code or barcode" />
        <FilterSelect
          label="Category"
          value={filters.category}
          onChange={(v) => set("category", v)}
          options={[{ value: "", label: "All" }, ...categories.map((c) => ({ value: c, label: c }))]}
        />
        <FilterSelect
          label="Business / Shop"
          value={filters.shopId}
          onChange={(v) => set("shopId", v)}
          options={[{ value: "", label: "All shops" }, ...shops.map((s) => ({ value: s.id, label: s.name }))]}
        />
        <FilterSelect
          label="Stock status"
          value={filters.status}
          onChange={(v) => set("status", v as Filters["status"])}
          options={[
            { value: "", label: "All" },
            { value: "restock", label: "Low & out of stock" },
            ...STOCK_STATUSES.map((s) => ({ value: s, label: s })),
            { value: "Inactive", label: "Inactive products" },
          ]}
        />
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

      {/* Wide screens: table. Related details share one cell (ID + code + barcode, selling + cost, stock + reorder) so it fits. */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse 2xl:min-w-[860px] text-sm">
          <thead>
            <HeadRow>
              <Th>Product</Th>
              <Th className="hidden xl:table-cell">Category</Th>
              <Th right>Price (LKR)</Th>
              <Th right>Stock</Th>
              <Th>Business / Shop</Th>
              <Th>Status</Th>
              <Th right>Actions</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={7}>No products match these filters.</EmptyRow>
            ) : (
              slice.map((p) => {
                const status = stockStatus(p);
                return (
                  <tr
                    key={p.id}
                    onClick={(e) => openRow(e, `/stock/products/${p.id}`)}
                    className={cn("border-t border-gray-100 tabular-nums hover:bg-gray-50", rowLinkClass, !p.active && "opacity-60")}
                  >
                    <td className="p-3.5">
                      <ProductName p={p} />
                    </td>
                    <td className="hidden p-3.5 xl:table-cell">{p.category}</td>
                    <td className="p-3.5 text-right">
                      <ProductPrice p={p} />
                    </td>
                    <td className="p-3.5 text-right">
                      <ProductStock p={p} status={status} />
                    </td>
                    <td className="p-3.5">
                      <p className="m-0">{lookup.shopName(p.shopId)}</p>
                    </td>
                    <td className="p-3.5">{p.active ? <StockStatusBadge status={status} /> : <Pill>Inactive</Pill>}</td>
                    <td className="whitespace-nowrap px-3.5 py-2 text-right">
                      <ProductActions p={p} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Narrower screens: one card per product */}
      <ul className="-mx-5 my-0 flex list-none flex-col p-0 lg:hidden">
        {slice.length === 0 ? (
          <li className="p-10 text-center text-sm text-muted">No products match these filters.</li>
        ) : (
          slice.map((p) => {
            const status = stockStatus(p);
            return (
              <li
                key={p.id}
                onClick={(e) => openRow(e, `/stock/products/${p.id}`)}
                className={cn(
                  "flex flex-col gap-3 border-t border-gray-100 px-5 py-4 tabular-nums first:border-t-0 hover:bg-gray-50",
                  rowLinkClass,
                  !p.active && "opacity-60",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <ProductName p={p} />
                  </div>
                  <div className="shrink-0 whitespace-nowrap">
                    <ProductActions p={p} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
                  <CardField label="Price (LKR)">
                    <ProductPrice p={p} />
                  </CardField>
                  <CardField label="Stock">
                    <ProductStock p={p} status={status} />
                  </CardField>
                  <CardField label="Category">{p.category}</CardField>
                  <CardField label="Business / Shop">{lookup.shopName(p.shopId)}</CardField>
                </div>
                <div>{p.active ? <StockStatusBadge status={status} /> : <Pill>Inactive</Pill>}</div>
              </li>
            );
          })
        )}
      </ul>

      <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
    </Card>
  );
}

/* Pieces shared by the table and the card view */

function ProductName({ p }: { p: Product }) {
  return (
    <>
      <p className="m-0 font-medium">
        <Link href={`/stock/products/${p.id}`} className="text-ink no-underline hover:underline">
          {p.name}
        </Link>
      </p>
      <p className="m-0 text-xs text-muted">
        <span className="font-semibold text-ink-2">{p.id}</span> · {p.code} · {p.unit}
      </p>
      {p.barcode && <p className="m-0 font-mono text-[11px] text-muted">{p.barcode}</p>}
    </>
  );
}

function ProductPrice({ p }: { p: Product }) {
  return (
    <>
      <p className="m-0 font-medium">{formatMoney(p.sellingPrice)}</p>
      <p className="m-0 text-xs text-muted">cost {formatMoney(p.purchasePrice)}</p>
    </>
  );
}

function ProductStock({ p, status }: { p: Product; status: StockStatus }) {
  return (
    <>
      <p
        className={cn(
          "m-0 font-semibold",
          status === "Out of stock" && "text-red-700",
          status === "Low stock" && "text-amber-700",
        )}
      >
        {formatQty(p.quantity)}
      </p>
      <p className="m-0 whitespace-nowrap text-xs text-muted">reorder at {formatQty(p.reorderLevel)}</p>
    </>
  );
}

function ProductActions({ p }: { p: Product }) {
  const allowed = useApp().access("stock.products");
  return (
    <>
      {allowed.edit && (
        <IconLink href={`/stock/products/${p.id}/edit`} label={`Edit ${p.name}`}>
          <PencilIcon />
        </IconLink>
      )}
      {allowed.delete && <DeleteProductButton id={p.id} name={p.name} quantity={p.quantity} />}
    </>
  );
}
