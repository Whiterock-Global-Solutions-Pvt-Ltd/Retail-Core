"use client";

import { useMemo, useState } from "react";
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
  EyeIcon,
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

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-collapse text-sm">
          <thead>
            <HeadRow>
              <Th>Promotion ID</Th>
              <Th>Name</Th>
              <Th>Code</Th>
              <Th>Discount type</Th>
              <Th right>Value</Th>
              <Th>Applies to</Th>
              <Th>Start</Th>
              <Th>End</Th>
              <Th>Status</Th>
              <Th right>Actions</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={10}>No promotions match these filters.</EmptyRow>
            ) : (
              slice.map((p) => (
                <tr key={p.id} className="border-t border-gray-100 tabular-nums hover:bg-gray-50/50">
                  <td className="whitespace-nowrap p-3.5 font-semibold">{p.id}</td>
                  <td className="p-3.5">
                    <p className="m-0 font-medium">{p.name}</p>
                    <p className="m-0 text-xs text-muted">{productScopeLabel(p)}</p>
                  </td>
                  <td className="p-3.5 font-mono text-xs">{p.code}</td>
                  <td className="p-3.5">{p.type}</td>
                  <td className="whitespace-nowrap p-3.5 text-right font-semibold">{discountValueLabel(p.type, p.value)}</td>
                  <td className="p-3.5">{appliesToLabel(p, shops, lookup)}</td>
                  <td className="whitespace-nowrap p-3.5">{formatDate(p.startDate)}</td>
                  <td className="whitespace-nowrap p-3.5">{formatDate(p.endDate)}</td>
                  <td className="p-3.5">
                    <PromotionStatusBadge status={promotionStatus(p, today)} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2 text-right">
                    <IconLink href={`/promotions/${p.id}`} label={`View ${p.name}`}>
                      <EyeIcon />
                    </IconLink>
                    <IconLink href={`/promotions/${p.id}/edit`} label={`Edit ${p.name}`}>
                      <PencilIcon />
                    </IconLink>
                    <DeletePromotionButton id={p.id} name={p.name} uses={p.stats.uses} />
                  </td>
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