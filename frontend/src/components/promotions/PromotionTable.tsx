"use client";

import { CardField } from "@/components/ui/CardField";
import { useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { rowLinkClass, useRowLink } from "@/components/ui/useRowLink";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { buildLookup, downloadCsv, todayLocal } from "@/lib/stock";
import {
  DISCOUNT_TYPES,
  PROMOTION_PAGE_SIZE,
  PROMOTION_STATUSES,
  appliesToLabel,
  discountValueLabel,
  productScopeLabel,
  promotionStatus,
} from "@/lib/promotions";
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
} from "@/components/stock/table-parts";
import type { Business, Shop } from "@/types";
import type { DiscountType, Promotion, PromotionStatus } from "@/types/index";
import { PromotionStatusBadge } from "./PromotionBadge";
import { DeletePromotionButton } from "./PromotionActions";

import { useApp } from "@/components/providers/AppProvider";
interface Filters {
  q: string;
  shopId: string;
  type: "" | DiscountType;
  status: "" | PromotionStatus;
}
const EMPTY: Filters = { q: "", shopId: "", type: "", status: "" };

// A fixed format ("en-GB"), so the server and the browser show the same text: "14 Nov 2026"
const formatDate = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "short", day: "numeric" }).format(
    new Date(year, month - 1, day),
  );
};

export function PromotionTable({
  promotions,
  businesses,
  shops,
}: {
  promotions: Promotion[];
  businesses: Business[];
  shops: Shop[];
}) {
  const openRow = useRowLink();
  const lookup = useMemo(() => buildLookup(businesses, shops), [businesses, shops]);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);
  const today = todayLocal();

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return promotions.filter((p) => {
      if (q && ![p.name, p.code, p.id].some((v) => v.toLowerCase().includes(q))) return false;
      // A promotion for "All shops" also runs in the chosen shop.
      if (filters.shopId && !p.allShops && !p.shopIds.includes(filters.shopId)) return false;
      if (filters.type && p.type !== filters.type) return false;
      if (filters.status && promotionStatus(p, today) !== filters.status) return false;
      return true;
    });
  }, [promotions, filters, today]);

  const { slice, pages, current, summary } = paginate(filtered, page, PROMOTION_PAGE_SIZE, "promotions");

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const exportRows = () =>
    downloadCsv(`promotions-${today}.csv`, [
      ["Promotion ID", "Name", "Code", "Discount type", "Value", "Min. spend", "Products", "Applies to", "Start", "End", "Status", "Uses", "Usage limit"],
      ...filtered.map((p) => [
        p.id,
        p.name,
        p.code,
        p.type,
        discountValueLabel(p.type, p.value),
        p.minSpend ?? "",
        productScopeLabel(p),
        appliesToLabel(p, shops, lookup),
        p.startDate,
        p.endDate,
        promotionStatus(p, today),
        p.stats.uses,
        p.usageLimit ?? "Unlimited",
      ]),
    ]);

  return (
    <Card>
      <div className="-mx-1 flex flex-wrap items-end gap-3 border-b border-line pb-4">
        <SearchInput value={filters.q} onChange={(v) => set("q", v)} placeholder="Search name or code" />
        <FilterSelect
          label="Business / Shop"
          value={filters.shopId}
          onChange={(v) => set("shopId", v)}
          options={[{ value: "", label: "All shops" }, ...shops.map((s) => ({ value: s.id, label: lookup.shopLabel(s.id) }))]}
        />
        <FilterSelect
          label="Discount type"
          value={filters.type}
          onChange={(v) => set("type", v as Filters["type"])}
          options={[{ value: "", label: "All" }, ...DISCOUNT_TYPES.map((t) => ({ value: t, label: t }))]}
        />
        <FilterSelect
          label="Status"
          value={filters.status}
          onChange={(v) => set("status", v as Filters["status"])}
          options={[{ value: "", label: "All" }, ...PROMOTION_STATUSES.map((s) => ({ value: s, label: s }))]}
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

      {/* Wide screens: compact table, related details stacked in one cell */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <HeadRow>
              <Th>Promotion</Th>
              <Th right>Discount</Th>
              <Th>Applies to</Th>
              <Th>Dates</Th>
              <Th>Status</Th>
              <Th right>Actions</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={6}>No promotions match these filters.</EmptyRow>
            ) : (
              slice.map((p) => (
                <tr
                  key={p.id}
                  onClick={(e) => openRow(e, `/promotions/${p.id}`)}
                  className={cn("border-t border-gray-100 align-top tabular-nums hover:bg-gray-50", rowLinkClass)}
                >
                  <td className="p-3.5 [overflow-wrap:anywhere]">
                    <PromotionName p={p} />
                  </td>
                  <td className="whitespace-nowrap p-3.5 text-right">
                    <p className="m-0 font-semibold">{discountValueLabel(p.type, p.value)}</p>
                    <p className="m-0 text-xs text-muted">{p.type}</p>
                  </td>
                  <td className="p-3.5">{appliesToLabel(p, shops, lookup)}</td>
                  <td className="whitespace-nowrap p-3.5">
                    <p className="m-0">{formatDate(p.startDate)}</p>
                    <p className="m-0 text-xs text-muted">to {formatDate(p.endDate)}</p>
                  </td>
                  <td className="p-3.5">
                    <PromotionStatusBadge status={promotionStatus(p, today)} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2 text-right">
                    <PromotionRowActions p={p} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Narrower screens: one card per promotion */}
      <ul className="-mx-5 my-0 flex list-none flex-col p-0 lg:hidden">
        {slice.length === 0 ? (
          <li className="p-10 text-center text-sm text-muted">No promotions match these filters.</li>
        ) : (
          slice.map((p) => (
            <li
              key={p.id}
              onClick={(e) => openRow(e, `/promotions/${p.id}`)}
              className={cn("flex flex-col gap-3 border-t border-gray-100 px-5 py-4 text-sm tabular-nums first:border-t-0 hover:bg-gray-50", rowLinkClass)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <PromotionName p={p} />
                </div>
                <div className="shrink-0 whitespace-nowrap">
                  <PromotionRowActions p={p} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
                <CardField label="Discount">
                  <span className="font-semibold">{discountValueLabel(p.type, p.value)}</span>
                  <span className="block text-xs text-muted">{p.type}</span>
                </CardField>
                <CardField label="Applies to">{appliesToLabel(p, shops, lookup)}</CardField>
                <CardField label="Start">{formatDate(p.startDate)}</CardField>
                <CardField label="End">{formatDate(p.endDate)}</CardField>
              </div>
              <div>
                <PromotionStatusBadge status={promotionStatus(p, today)} />
              </div>
            </li>
          ))
        )}
      </ul>

      <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
    </Card>
  );
}

/* Pieces shared by the table and the card view */

function PromotionName({ p }: { p: Promotion }) {
  return (
    <>
      <p className="m-0 font-medium">
        <Link href={`/promotions/${p.id}`} className="text-ink no-underline hover:underline">
          {p.name}
        </Link>
      </p>
      <p className="m-0 text-xs text-muted">
        <span className="font-semibold text-ink-2">{p.id}</span> · <span className="font-mono">{p.code}</span>
      </p>
      <p className="m-0 text-xs text-muted">{productScopeLabel(p)}</p>
    </>
  );
}

function PromotionRowActions({ p }: { p: Promotion }) {
  const allowed = useApp().access("promotions.list");
  return (
    <>
      {allowed.edit && (
        <IconLink href={`/promotions/${p.id}/edit`} label={`Edit ${p.name}`}>
          <PencilIcon />
        </IconLink>
      )}
      {allowed.delete && <DeletePromotionButton id={p.id} name={p.name} uses={p.stats.uses} />}
    </>
  );
}