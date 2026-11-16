"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { CellStack, DataTable, type Column } from "@/components/ui/DataTable";
import { FilterBar, type FilterDef } from "@/components/ui/FilterBar";
import { Pagination } from "@/components/ui/Pagination";
import { IconButton } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { formatDate } from "@/lib/utils";
import type { ShopRow } from "@/lib/mock-data";

const PAGE_SIZE = 8;
const EMPTY_FILTERS = { business: "all", status: "all" };

/** Example of the shared list pattern: FilterBar + DataTable + Pagination + ConfirmDialog. */
export function ShopTable({ rows }: { rows: ShopRow[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<ShopRow | null>(null);

  const filterDefs: FilterDef[] = [
    {
      name: "business",
      label: "Business",
      options: [{ value: "all", label: "All" }, ...[...new Set(rows.map((r) => r.business))].map((b) => ({ value: b, label: b }))],
    },
    {
      name: "status",
      label: "Status",
      options: [
        { value: "all", label: "All" },
        { value: "Active", label: "Active" },
        { value: "Inactive", label: "Inactive" },
      ],
    },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (filters.business === "all" || r.business === filters.business) &&
        (filters.status === "all" || r.status === filters.status) &&
        (!q || [r.code, r.name, r.manager].some((v) => v.toLowerCase().includes(q))),
    );
  }, [rows, search, filters]);

  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: Column<ShopRow>[] = [
    { key: "code", header: "Shop code", className: "font-semibold" },
    { key: "name", header: "Business / Shop", cell: (r) => <CellStack primary={r.name} secondary={r.business} /> },
    { key: "manager", header: "Branch manager" },
    { key: "phone", header: "Contact" },
    { key: "opens", header: "Opens" },
    { key: "closes", header: "Closes" },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "createdAt", header: "Created", cell: (r) => <span className="text-muted">{formatDate(r.createdAt)}</span> },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(r) => r.id}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by shop code, name or manager"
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
            }}
          />
        }
        actions={(r) => (
          <div className="inline-flex gap-1.5">
            <IconButton label={`View ${r.name}`} icon={<Eye className="size-4" />} onClick={() => router.push(`/shops/${r.id}`)} />
            <IconButton label={`Edit ${r.name}`} icon={<Pencil className="size-4" />} onClick={() => router.push(`/shops/${r.id}/edit`)} />
            <IconButton label={`Delete ${r.name}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(r)} />
          </div>
        )}
        footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} noun="shops" onPageChange={setPage} />}
        emptyMessage="No shops match these filters."
      />

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          // TODO: call DELETE /api/shops/{id}/ then router.refresh()
        }}
        title="Delete shop?"
        message={`${toDelete?.name ?? ""} will be removed. Sales, stock and staff records linked to it are kept for history.`}
        confirmLabel="Delete shop"
        danger
      />
    </>
  );
}
