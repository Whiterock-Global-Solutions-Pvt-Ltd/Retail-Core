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
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { formatCurrency, formatDate } from "@/lib/utils";
import { EXPENSE_PAYMENT_METHODS, monthKey, monthLabel, type ExpenseRow } from "@/lib/expenses";
import { ExpenseDocsModal } from "./ExpenseDocsModal";

const PAGE_SIZE = 10;
const EMPTY_FILTERS: Record<string, string> = { month: "all", category: "all", method: "all" };

const withAll = (options: { value: string; label: string }[]) => [{ value: "all", label: "All" }, ...options];
const plain = (values: string[]) => values.map((v) => ({ value: v, label: v }));

interface ExpenseListProps {
  rows: ExpenseRow[];
  categories: string[];
}

export function ExpenseList({ rows: initialRows, categories }: ExpenseListProps) {
  const router = useRouter();
  // Business / shop chosen in the top bar
  const { businessId, shopId, access } = useApp();
  const allowed = access("expenses.list");
  const canSeeDocs = access("expenses.documents").view;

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
        (!q ||
          [r.id, r.description, r.paidTo, r.invoiceNumber ?? "", r.submittedBy, r.category].some((v) =>
            v.toLowerCase().includes(q),
          )),
    );
  }, [rows, search, filters, businessId, shopId]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

   // Related details share one cell (ID + date, amount + method) so the table fits the screen.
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
    { key: "shop", header: "Business / Shop", cell: (r) => <span className="font-medium">{r.shop}</span> },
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
    { key: "submittedBy", header: "Submitted by", cell: (r) => <span className="whitespace-nowrap">{r.submittedBy}</span> },
  ];

  function confirmDelete() {
    if (!toDelete) return;
    // TODO: DELETE /api/expenses/{id}/ then router.refresh()
    setRows((prev) => prev.filter((r) => r.id !== toDelete.id));
  }

  return (
    <>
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
            {canSeeDocs && <IconButton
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
            />}
            {allowed.edit && (
              <IconButton label={`Edit ${r.id}`} icon={<Pencil className="size-4" />} onClick={() => router.push(`/expenses/${r.id}/edit`)} />
            )}
            {allowed.delete && (
              <IconButton label={`Delete ${r.id}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(r)} />
            )}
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

      {docsFor && (
        <ExpenseDocsModal
          expense={docsFor}
          onClose={() => setDocsFor(null)}
          onChange={(attachments) => setRows((all) => all.map((x) => (x.id === docsFor.id ? { ...x, attachments } : x)))}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete expense?"
        message={
          toDelete
            ? `${toDelete.id} – ${toDelete.description} (${formatCurrency(toDelete.amount)}) will be deleted with its attachments. It will no longer be counted in reports.`
            : ""
        }
        confirmLabel="Delete expense"
        danger
      />
    </>
  );
}