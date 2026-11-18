"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Paperclip, Pencil, Trash2 } from "lucide-react";
import {
  CellStack,
  ConfirmDialog,
  DataTable,
  FilterBar,
  IconButton,
  Pagination,
  StatCard,
  StatGrid,
  StatusBadge,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { formatCurrency, formatDate } from "@/lib/utils";
import { EXPENSE_PAYMENT_METHODS, EXPENSE_STATUSES, monthKey, monthLabel, type ExpenseRow } from "@/lib/expenses";
import { ExpenseDocsModal } from "./ExpenseDocsModal";

const PAGE_SIZE = 10;
const EMPTY_FILTERS: Record<string, string> = { month: "all", category: "all", method: "all", status: "all" };

const withAll = (options: { value: string; label: string }[]) => [{ value: "all", label: "All" }, ...options];
const plain = (values: string[]) => values.map((v) => ({ value: v, label: v }));

interface ExpenseListProps {
  rows: ExpenseRow[];
  categories: string[];
}

export function ExpenseList({ rows: initialRows, categories }: ExpenseListProps) {
  const router = useRouter();
  // Business / shop chosen in the top bar
  const { businessId, shopId, businesses, shops } = useApp();

  const [rows, setRows] = useState(initialRows);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [docsFor, setDocsFor] = useState<ExpenseRow | null>(null);
  const [toDelete, setToDelete] = useState<ExpenseRow | null>(null);

  const months = [...new Set(rows.map((r) => monthKey(r.date)))].sort().reverse();

  const filterDefs: FilterDef[] = [
    { name: "month", label: "Month", options: withAll(months.map((m) => ({ value: m, label: monthLabel(m) }))) },
    { name: "category", label: "Category", options: withAll(plain(categories)) },
    { name: "method", label: "Payment method", options: withAll(plain(EXPENSE_PAYMENT_METHODS)) },
    { name: "status", label: "Status", options: withAll(plain(EXPENSE_STATUSES)) },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (businessId === "all" || r.businessId === businessId) &&
        (shopId === "all" || r.shopId === shopId) &&
        (filters.month === "all" || monthKey(r.date) === filters.month) &&
        (filters.category === "all" || r.category === filters.category) &&
        (filters.method === "all" || r.paymentMethod === filters.method) &&
        (filters.status === "all" || r.status === filters.status) &&
        (!q ||
          [r.id, r.description, r.paidTo, r.invoiceNumber ?? "", r.submittedBy, r.category].some((v) =>
            v.toLowerCase().includes(q),
          )),
    );
  }, [rows, search, filters, businessId, shopId]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Stats follow the filters, so "Total spent" always matches the table
  const counted = filtered.filter((r) => r.status !== "Rejected");
  const totalSpent = counted.reduce((s, r) => s + r.amount, 0);
  const pending = filtered.filter((r) => r.status === "Pending");
  const pendingTotal = pending.reduce((s, r) => s + r.amount, 0);
  const byCategory = new Map<string, number>();
  counted.forEach((r) => byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + r.amount));
  const top = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0];

  const scopeLabel = [
    businessId === "all" ? "All businesses" : businesses.find((b) => b.id === businessId)?.name,
    shopId === "all" ? "all shops" : shops.find((s) => s.id === shopId)?.name,
  ].join(" · ");

   // Related details share one cell (ID + date, shop + business, amount + method, status + who submitted) so the table fits the screen.
  const columns: Column<ExpenseRow>[] = [
    {
      key: "id",
      header: "Expense",
      cell: (r) => (
        <CellStack
          primary={<span className="whitespace-nowrap font-semibold">{r.id}</span>}
          secondary={<span className="whitespace-nowrap">{formatDate(r.date)}</span>}
        />
      ),
    },
    { key: "shop", header: "Shop", cell: (r) => <CellStack primary={r.shop} secondary={r.business} /> },
    {
      key: "description",
      header: "Description",
      cell: (r) => (
        <div className="max-w-48 2xl:max-w-80" title={r.description}>
          <CellStack primary={<span className="block truncate">{r.description}</span>} secondary={`Paid to ${r.paidTo}`} />
        </div>
      ),
    },
    { key: "category", header: "Category" },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (r) => (
        <CellStack
          primary={<span className="whitespace-nowrap font-semibold">{formatCurrency(r.amount)}</span>}
          secondary={<span className="whitespace-nowrap">{r.paymentMethod}</span>}
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <div className="flex flex-col items-start gap-0.5">
          <StatusBadge status={r.status} />
          <span className="whitespace-nowrap text-xs text-muted">by {r.submittedBy}</span>
        </div>
      ),
    },
  ];

  function confirmDelete() {
    if (!toDelete) return;
    // TODO: DELETE /api/expenses/{id}/ then router.refresh()
    setRows((prev) => prev.filter((r) => r.id !== toDelete.id));
  }

  return (
    <>
      <p className="-mb-2 text-[13px] text-muted">
        Showing <span className="font-semibold text-ink">{scopeLabel}</span>. Change the business or shop in the top bar.
      </p>

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(r) => r.id}
        minWidth={880}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by ID, description, paid to, invoice no. or person"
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
              setFilters(EMPTY_FILTERS);
              setSearch("");
              setPage(1);
            }}
          />
        }
        actions={(r) => (
          <div className="inline-flex gap-1.5">
            <IconButton
              label={`View documents for ${r.id} (${r.attachments.length})`}
              icon={
                <span className="relative">
                  <Paperclip className="size-4" />
                  {r.attachments.length > 0 && (
                    <span className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                      {r.attachments.length}
                    </span>
                  )}
                </span>
              }
              onClick={() => setDocsFor(r)}
            />
            <IconButton label={`Edit ${r.id}`} icon={<Pencil className="size-4" />} onClick={() => router.push(`/expenses/${r.id}/edit`)} />
            <IconButton label={`Delete ${r.id}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(r)} />
          </div>
        )}
        footer={
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            total={filtered.length}
            noun="expenses"
            onPageChange={setPage}
            note={`Total ${formatCurrency(filtered.reduce((s, r) => s + r.amount, 0))}`}
          />
        }
        emptyMessage={
          rows.length === 0
            ? "No expenses yet. Click “Add expense” to record the first one."
            : "No expenses match these filters. Try another month or clear the filters."
        }
      />

      {docsFor && <ExpenseDocsModal expense={docsFor} onClose={() => setDocsFor(null)} />}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete expense?"
        message={
          toDelete
            ? `${toDelete.id} – ${toDelete.description} (${formatCurrency(toDelete.amount)}) will be deleted with its attachments.${
                toDelete.status === "Approved" ? " This expense was already approved and is included in reports." : ""
              }`
            : ""
        }
        confirmLabel="Delete expense"
        danger
      />
    </>
  );
}