"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { TABLE_PAGE_SIZE, downloadCsv, formatChange, formatDateTime, todayLocal } from "@/lib/stock";
import type { Business, Shop } from "@/types";
import type { AdjustmentType, Product, StockAdjustment } from "@/types/index";
import { type BadgeTone, Pill } from "./StockBadge";
import { EmptyRow, HeadRow, Pager, Th, paginate } from "./table-parts";

const TYPE_TONE: Record<AdjustmentType, BadgeTone> = { "Stock In": "green", "Stock Out": "red", Correction: "blue" };

export function AdjustmentList({
  adjustments,
  products,
  businesses,
  shops,
}: {
  adjustments: StockAdjustment[];
  products: Product[];
  businesses: Business[];
  shops: Shop[];
}) {
  const lookup = useMemo(() => {
    const shopById = new Map(shops.map((shop) => [shop.id, shop]));
    const shopName = (id: string) => shopById.get(id)?.name ?? `${id} (deleted)`;

    return {
      shopName,
      shopLabel: shopName,
    };
  }, [shops]);
  const productName = useMemo(() => {
    const names = new Map(products.map((p) => [p.id, p.name]));
    return (id: string) => names.get(id) ?? `${id} (deleted)`;
  }, [products]);
  const [page, setPage] = useState(1);
  const { slice, pages, current, summary } = paginate(adjustments, page, TABLE_PAGE_SIZE, "adjustments");

  const exportRows = () =>
    downloadCsv(`stock-adjustments-${todayLocal()}.csv`, [
      ["ID", "Date & time", "Shop", "Product", "Type", "Previous", "Change", "New", "Reason", "Reference", "Notes", "Updated by"],
      ...adjustments.map((a) => [
        a.id,
        formatDateTime(a.at),
        lookup.shopLabel(a.shopId),
        productName(a.productId),
        a.type,
        a.previous,
        a.change,
        a.newQuantity,
        a.reason,
        a.reference ?? "",
        a.notes ?? "",
        a.by,
      ]),
    ]);

  return (
    <Card>
      <CardHeader
        title="Recent adjustments"
        action={
          <Button variant="secondary" size="sm" onClick={exportRows}>
            Export
          </Button>
        }
      />
      {/* Wide screens: table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse 2xl:min-w-[760px] text-sm">
          <thead>
            <HeadRow>
              <Th>ID</Th>
              <Th>Date &amp; time</Th>
              <Th>Product / Shop</Th>
              <Th>Type</Th>
              <Th right>Stock change</Th>
              <Th>Reason</Th>
              <Th className="hidden xl:table-cell">Updated by</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={7}>No adjustments yet.</EmptyRow>
            ) : (
              slice.map((a) => (
                <tr key={a.id} className="border-t border-gray-100 tabular-nums">
                  <td className="whitespace-nowrap p-3.5 font-semibold">{a.id}</td>
                  <td className="whitespace-nowrap p-3.5">{formatDateTime(a.at)}</td>
                  <td className="p-3.5">
                    <Link href={`/stock/products/${a.productId}`} className="block font-medium text-gray-900 no-underline hover:underline">
                      {productName(a.productId)}
                    </Link>
                    <span className="text-xs text-muted">{lookup.shopName(a.shopId)}</span>
                  </td>
                  <td className="p-3.5">
                    <Pill tone={TYPE_TONE[a.type]}>{a.type}</Pill>
                  </td>
                  <td className="whitespace-nowrap p-3.5 text-right">
                    <span className="text-muted">{a.previous} → </span>
                    <span className="font-semibold">{a.newQuantity}</span>
                    <span className={cn("ml-1.5 text-xs font-semibold", a.change > 0 ? "text-green-700" : "text-red-700")}>
                      ({formatChange(a.change)})
                    </span>
                  </td>
                  <td className="p-3.5">
                    <p className="m-0">{a.reason}</p>
                    {(a.reference || a.notes) && (
                      <p className="m-0 text-xs text-muted">{[a.reference, a.notes].filter(Boolean).join(" · ")}</p>
                    )}
                  </td>
                  <td className="hidden whitespace-nowrap p-3.5 xl:table-cell">{a.by}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Narrower screens: one card per adjustment */}
      <ul className="-mx-5 my-0 flex list-none flex-col p-0 lg:hidden">
        {slice.length === 0 ? (
          <li className="p-10 text-center text-sm text-muted">No adjustments yet.</li>
        ) : (
          slice.map((a) => (
            <li key={a.id} className="flex flex-col gap-2.5 border-t border-gray-100 px-5 py-4 text-sm tabular-nums first:border-t-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <Link href={`/stock/products/${a.productId}`} className="block font-medium text-gray-900 no-underline hover:underline">
                    {productName(a.productId)}
                  </Link>
                  <span className="text-xs text-muted">{lookup.shopName(a.shopId)}</span>
                </div>
                <Pill tone={TYPE_TONE[a.type]}>{a.type}</Pill>
              </div>
              <span>
                <span className="text-muted">{a.previous} → </span>
                <span className="font-semibold">{a.newQuantity}</span>
                <span className={cn("ml-1.5 text-xs font-semibold", a.change > 0 ? "text-green-700" : "text-red-700")}>
                  ({formatChange(a.change)})
                </span>
              </span>
              <div className="[overflow-wrap:anywhere]">
                <p className="m-0">{a.reason}</p>
                {(a.reference || a.notes) && (
                  <p className="m-0 text-xs text-muted">{[a.reference, a.notes].filter(Boolean).join(" · ")}</p>
                )}
              </div>
              <p className="m-0 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                <span>by {a.by}</span>
                <span>{formatDateTime(a.at)}</span>
                <span>{a.id}</span>
              </p>
            </li>
          ))
        )}
      </ul>
      <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
    </Card>
  );
}