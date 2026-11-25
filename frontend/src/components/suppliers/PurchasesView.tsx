"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PackageCheck, Plus, Wallet } from "lucide-react";
import {
  Alert,
  Button,
  CellStack,
  ConfirmDialog,
  DataTable,
  FilterBar,
  IconButton,
  Pagination,
  StatusBadge,
  type Column,
  type FilterDef,
} from "@/components";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { receivePurchase } from "@/lib/suppliers/actions";
import { PURCHASE_STATUSES, balanceOf, isReceived, type SupplierPurchase, type SupplierRecord } from "@/lib/suppliers";
import type { Product } from "@/types/index";
import { PaymentDrawer } from "@/components/suppliers/PaymentDrawer";
import { PurchaseDrawer } from "@/components/suppliers/PurchaseDrawer";
import { SupplierTabs } from "@/components/suppliers/SupplierTabs";

import { useApp } from "@/components/providers/AppProvider";
const PAGE_SIZE = 10;
const EMPTY: Record<string, string> = { supplier: "all", shop: "all", status: "all", delivery: "all" };

interface PurchasesViewProps {
  purchases: SupplierPurchase[];
  suppliers: SupplierRecord[];
  products: Product[];
  /** On a supplier's profile: only that supplier, no supplier column or filter */
  supplierId?: string;
  /** Purchase orders page: show the Suppliers tabs with "New purchase" at their right end (off on the profile, which has its own) */
  showNewButton?: boolean;
}

/** Purchase orders with filters, "Mark as received" and "Record payment" per order. */
export function PurchasesView({
  purchases,
  suppliers,
  products,
  supplierId,
  showNewButton = true,
}: PurchasesViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState<SupplierPurchase | null>(null);
  const [receiving, setReceiving] = useState<SupplierPurchase | null>(null);
  const [flash, setFlash] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? id;
  const shopNames = [...new Set(purchases.map((p) => p.shop))].sort();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchases.filter(
      (p) =>
        (filters.supplier === "all" || p.supplierId === filters.supplier) &&
        (filters.shop === "all" || p.shop === filters.shop) &&
        (filters.status === "all" || p.status === filters.status) &&
        (filters.delivery === "all" || (filters.delivery === "received") === isReceived(p)) &&
        (!q || `${p.id} ${supplierName(p.supplierId)} ${p.shop}`.toLowerCase().includes(q)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchases, search, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const owed = filtered.reduce((s, p) => s + balanceOf(p), 0);

  const filterDefs: FilterDef[] = [
    ...(supplierId
      ? []
      : [
          {
            name: "supplier",
            label: "Supplier",
            options: [
              { value: "all", label: "All" },
              ...suppliers
                .filter((s) => purchases.some((p) => p.supplierId === s.id))
                .map((s) => ({ value: s.id, label: s.name })),
            ],
          },
        ]),
    {
      name: "shop",
      label: "Shop",
      options: [{ value: "all", label: "All" }, ...shopNames.map((s) => ({ value: s, label: s }))],
    },
    {
      name: "status",
      label: "Payment",
      options: [{ value: "all", label: "All" }, ...PURCHASE_STATUSES.map((s) => ({ value: s, label: s }))],
    },
    {
      name: "delivery",
      label: "Delivery",
      options: [
        { value: "all", label: "All" },
        { value: "awaiting", label: "Awaiting delivery" },
        { value: "received", label: "Received" },
      ],
    },
  ];

  const columns: Column<SupplierPurchase>[] = [
    {
      key: "id",
      header: "Purchase order",
      cell: (p) => (
        <CellStack
          primary={<span className="whitespace-nowrap font-semibold">{p.id}</span>}
          secondary={<span className="whitespace-nowrap">{formatDate(p.date)}</span>}
        />
      ),
    },
    ...(supplierId
      ? []
      : [
          {
            key: "supplier",
            header: "Supplier",
            cell: (p: SupplierPurchase) => (
              <Link href={`/suppliers/${p.supplierId}`} className="font-medium text-ink no-underline hover:underline">
                {supplierName(p.supplierId)}
              </Link>
            ),
          },
        ]),
    {
      key: "shop",
      header: "Shop / items",
      cell: (p) => (
        <CellStack
          primary={p.shop}
          secondary={
            <span title={p.lines?.map((l) => `${l.name} × ${l.quantity}`).join("\n")}>
              {p.items} items{p.lines?.length ? ` · ${p.lines.length} product${p.lines.length > 1 ? "s" : ""}` : ""}
            </span>
          }
        />
      ),
    },
    {
      key: "delivery",
      header: "Delivery",
      cell: (p) =>
        isReceived(p) ? (
          <span className="whitespace-nowrap text-xs font-medium text-green-700">✓ Received</span>
        ) : (
          <span className="whitespace-nowrap text-xs font-medium text-amber-700">Awaiting delivery</span>
        ),
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      cell: (p) => (
        <CellStack
          primary={<span className="whitespace-nowrap">{formatCurrency(p.total)}</span>}
          secondary={<span className="whitespace-nowrap">paid {formatCurrency(p.paid)}</span>}
        />
      ),
    },
    {
      key: "balance",
      header: "Balance",
      align: "right",
      cell: (p) => (
        <CellStack
          primary={
            <span className={cn("whitespace-nowrap", balanceOf(p) > 0 && "font-semibold")}>
              {formatCurrency(balanceOf(p))}
            </span>
          }
          secondary={
            <span className={cn("whitespace-nowrap", p.status === "Overdue" && "font-medium text-red-700")}>
              due {formatDate(p.dueDate)}
            </span>
          }
        />
      ),
    },
    { key: "status", header: "Payment", cell: (p) => <StatusBadge status={p.status} /> },
  ];

  async function confirmReceive(po: SupplierPurchase) {
    const result = await receivePurchase(po.id);
    setFlash(
      result.ok
        ? { tone: "success", text: `${po.id} received. ${po.items} items added to ${po.shop} stock.` }
        : { tone: "danger", text: result.error },
    );
    router.refresh();
  }

  const done = (text: string) => {
    setCreating(false);
    setPaying(null);
    setFlash({ tone: "success", text });
    router.refresh();
  };

  const { access } = useApp();
  const allowed = access("suppliers.purchases");
  const canPay = access("suppliers.payments").add;
  return (
    <>
      {showNewButton && (
        <SupplierTabs
          actions={
            allowed.add && (
              <Button
                icon={<Plus className="size-4" aria-hidden="true" />}
                onClick={() => {
                  setFlash(null);
                  setCreating(true);
                }}
              >
                New purchase
              </Button>
            )
          }
        />
      )}
      {flash && <Alert tone={flash.tone}>{flash.text}</Alert>}

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(p) => p.id}
        minWidth={supplierId ? 720 : 860}
        toolbar={
          <FilterBar
            searchPlaceholder={supplierId ? "Search by PO number or shop" : "Search by PO number, supplier or shop"}
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            filters={filterDefs}
            values={filters}
            onChange={(name, value) => {
              setFilters((f) => ({ ...f, [name]: value }));
              setPage(1);
            }}
            onClear={() => {
              setFilters(EMPTY);
              setSearch("");
              setPage(1);
            }}
          />
        }
        actions={(p) => (
          <div className="inline-flex gap-1.5">
            {allowed.edit && !isReceived(p) && (
              <IconButton
                label={`Mark ${p.id} as received`}
                icon={<PackageCheck className="size-4" />}
                onClick={() => setReceiving(p)}
              />
            )}
            {canPay && balanceOf(p) > 0 && (
              <IconButton
                label={`Record payment for ${p.id}`}
                icon={<Wallet className="size-4" />}
                onClick={() => {
                  setFlash(null);
                  setPaying(p);
                }}
              />
            )}
          </div>
        )}
        footer={
          <Pagination
            page={current}
            pageSize={PAGE_SIZE}
            total={filtered.length}
            noun="purchase orders"
            onPageChange={setPage}
            note={`Total ${formatCurrency(filtered.reduce((s, p) => s + p.total, 0))} · still owed ${formatCurrency(owed)}`}
          />
        }
        emptyMessage={purchases.length ? "No purchase orders match these filters." : "No purchase orders yet."}
      />

      {creating && (
        <PurchaseDrawer
          suppliers={suppliers.filter((s) => s.status === "Active")}
          products={products}
          supplierId={supplierId}
          onClose={() => setCreating(false)}
          onSaved={done}
        />
      )}
      {paying && (
        <PaymentDrawer
          suppliers={suppliers}
          unpaid={purchases.filter((p) => balanceOf(p) > 0)}
          supplierId={paying.supplierId}
          purchaseId={paying.id}
          onClose={() => setPaying(null)}
          onSaved={done}
        />
      )}
      <ConfirmDialog
        open={receiving !== null}
        onClose={() => setReceiving(null)}
        onConfirm={() => receiving && confirmReceive(receiving)}
        title={`Mark ${receiving?.id ?? ""} as received?`}
        message={
          receiving
            ? `${receiving.items} items will be added to ${receiving.shop} stock${
                receiving.lines?.length
                  ? ` (${receiving.lines.map((l) => `${l.name} × ${l.quantity}`).join(", ")})`
                  : ""
              }. Check the delivery first.`
            : ""
        }
        confirmLabel="Received, add to stock"
      />
    </>
  );
}