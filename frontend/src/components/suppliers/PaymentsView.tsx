"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Paperclip, Wallet } from "lucide-react";
import { Alert, Button, CellStack, DataTable, FilterBar, Pagination, type Column, type FilterDef } from "@/components";
import { formatCurrency, formatDate } from "@/lib/utils";
import { downloadCsv } from "@/lib/utils/csv";
import { monthLabel } from "@/lib/utils/dates";
import {
  PAYMENT_METHODS,
  balanceOf,
  type SupplierPayment,
  type SupplierPurchase,
  type SupplierRecord,
} from "@/lib/suppliers";
import { PaymentDrawer } from "@/components/suppliers/PaymentDrawer";
import { SupplierTabs } from "@/components/suppliers/SupplierTabs";

import { useApp } from "@/components/providers/AppProvider";
const PAGE_SIZE = 15;
const EMPTY: Record<string, string> = { supplier: "all", method: "all", month: "all" };

interface PaymentsViewProps {
  payments: SupplierPayment[];
  purchases: SupplierPurchase[];
  suppliers: SupplierRecord[];
  /** On a supplier's profile: only that supplier, no supplier column or filter */
  supplierId?: string;
  /** Payments page: show the Suppliers tabs with "Record payment" at their right end (off on the profile, which has its own) */
  showRecordButton?: boolean;
}

/** Payment history: every payment to suppliers, with filters, total and CSV download. */
export function PaymentsView({
  payments,
  purchases,
  suppliers,
  supplierId,
  showRecordButton = true,
}: PaymentsViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState(false);
  const [flash, setFlash] = useState("");
  const canPay = useApp().access("suppliers.payments").add;
  // Payment slips are supplier documents (Users & Roles)
  const canSeeDocs = useApp().access("suppliers.documents").view;

  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? id;
  const shopOf = (purchaseId: string) => purchases.find((p) => p.id === purchaseId)?.shop ?? "";
  const months = [...new Set(payments.map((p) => p.date.slice(0, 7)))].sort().reverse();
  const unpaid = purchases.filter((p) => balanceOf(p) > 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter(
      (p) =>
        (filters.supplier === "all" || p.supplierId === filters.supplier) &&
        (filters.method === "all" || p.method === filters.method) &&
        (filters.month === "all" || p.date.startsWith(filters.month)) &&
        (!q ||
          `${p.id} ${p.purchaseId} ${p.reference ?? ""} ${supplierName(p.supplierId)} ${p.recordedBy}`
            .toLowerCase()
            .includes(q)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payments, search, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const totalPaid = filtered.reduce((s, p) => s + p.amount, 0);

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
                .filter((s) => payments.some((p) => p.supplierId === s.id))
                .map((s) => ({ value: s.id, label: s.name })),
            ],
          },
        ]),
    {
      name: "method",
      label: "Method",
      options: [{ value: "all", label: "All" }, ...PAYMENT_METHODS.map((m) => ({ value: m, label: m }))],
    },
    {
      name: "month",
      label: "Month",
      options: [{ value: "all", label: "All" }, ...months.map((m) => ({ value: m, label: monthLabel(m) }))],
    },
  ];

  const columns: Column<SupplierPayment>[] = [
    {
      key: "id",
      header: "Payment",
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
            cell: (p: SupplierPayment) => (
              <Link href={`/suppliers/${p.supplierId}`} className="font-medium text-ink no-underline hover:underline">
                {supplierName(p.supplierId)}
              </Link>
            ),
          },
        ]),
    {
      key: "purchaseId",
      header: "Purchase order",
      cell: (p) => <CellStack primary={p.purchaseId} secondary={shopOf(p.purchaseId)} />,
    },
    {
      key: "method",
      header: "Method",
            cell: (p) => (
        <CellStack
          primary={
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              {p.method}
              {canSeeDocs && p.attachments?.length ? (
                <span
                  className="inline-flex items-center gap-0.5 text-xs text-muted"
                  title={p.attachments.map((a) => a.name).join("\n")}
                >
                  <Paperclip className="size-3.5" aria-hidden="true" />
                  {p.attachments.length}
                  <span className="sr-only"> attached files</span>
                </span>
              ) : null}
            </span>
          }
          secondary={p.reference ?? "—"}
        />
      ),
    },
    {
      key: "recordedBy",
      header: "Recorded by",
      cell: (p) => <span className="whitespace-nowrap">{p.recordedBy}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (p) => <span className="whitespace-nowrap font-semibold">{formatCurrency(p.amount)}</span>,
    },
  ];

  function exportCsv() {
    downloadCsv(`supplier-payments${supplierId ? `-${supplierId}` : ""}.csv`, [
      [
        "Payment ID",
        "Date",
        "Supplier",
        "Purchase order",
        "Shop",
        "Method",
        "Reference",
        "Attachments",
        "Recorded by",
        "Amount (LKR)",
        
      ],
      ...filtered.map((p) => [
        p.id,
        p.date,
        supplierName(p.supplierId),
        p.purchaseId,
        shopOf(p.purchaseId),
        p.method,
        p.reference ?? "",
        canSeeDocs ? (p.attachments?.map((a) => a.name).join("; ") ?? "") : "",
        p.recordedBy,
        p.amount.toFixed(2),
      ]),
    ]);
  }

  return (
    <>
      {showRecordButton && (
        <SupplierTabs
          actions={
            canPay && (
            <Button
              icon={<Wallet className="size-4" aria-hidden="true" />}
              disabled={unpaid.length === 0}
              title={unpaid.length === 0 ? "Every purchase order is fully paid" : undefined}
              onClick={() => {
                setFlash("");
                setPaying(true);
              }}
            >
              Record payment
            </Button>
            )
          }
        />
      )}
      {flash && <Alert tone="success">{flash}</Alert>}

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(p) => p.id}
        minWidth={supplierId ? 640 : 760}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by payment ID, PO, reference or person"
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
            actions={
              <Button
                variant="secondary"
                icon={<Download className="size-4" aria-hidden="true" />}
                onClick={exportCsv}
                disabled={filtered.length === 0}
              >
                Download CSV
              </Button>
            }
          />
        }
        footer={
          <Pagination
            page={current}
            pageSize={PAGE_SIZE}
            total={filtered.length}
            noun="payments"
            onPageChange={setPage}
            note={`Total paid ${formatCurrency(totalPaid)}`}
          />
        }
        emptyMessage={payments.length ? "No payments match these filters." : "No payments recorded yet."}
      />

      {paying && (
        <PaymentDrawer
          suppliers={suppliers}
          unpaid={unpaid}
          supplierId={supplierId}
          onClose={() => setPaying(false)}
          onSaved={(text) => {
            setPaying(false);
            setFlash(text);
            router.refresh();
          }}
        />
      )}
    </>
  );
}