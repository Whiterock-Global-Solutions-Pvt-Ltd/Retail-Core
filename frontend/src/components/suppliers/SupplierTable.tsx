"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Plus } from "lucide-react";
import { Button, CellStack, DataTable, FilterBar, IconButton, Pagination, StatusBadge, type Column, type FilterDef } from "@/components";
import { PAYMENT_TERMS, SUPPLIER_CATEGORIES, type SupplierRecord } from "@/lib/suppliers";

const PAGE_SIZE = 10;
const EMPTY_FILTERS: Record<string, string> = { category: "all", terms: "all", status: "all" };

const withAll = (values: string[]) => [{ value: "all", label: "All" }, ...values.map((v) => ({ value: v, label: v }))];

export function SupplierTable({ rows }: { rows: SupplierRecord[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const filterDefs: FilterDef[] = [
    { name: "category", label: "Category", options: withAll(SUPPLIER_CATEGORIES) },
    { name: "terms", label: "Payment terms", options: withAll(PAYMENT_TERMS) },
    { name: "status", label: "Status", options: withAll(["Active", "Inactive"]) },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (filters.category === "all" || r.category === filters.category) &&
        (filters.terms === "all" || r.paymentTerms === filters.terms) &&
        (filters.status === "all" || r.status === filters.status) &&
        (!q ||
          [r.id, r.name, r.company, r.contactPerson, r.phone, r.email ?? "", r.city].some((v) =>
            v.toLowerCase().includes(q),
          )),
    );
  }, [rows, search, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    // Related details share one cell (name + ID + company, person + phone, category + terms) so the table fits the screen.
  const columns: Column<SupplierRecord>[] = [
    {
      key: "name",
      header: "Supplier",
      cell: (r) => (
        <CellStack
          primary={
            <Link href={`/suppliers/${r.id}`} className="text-ink no-underline hover:underline">
              {r.name}
            </Link>
          }
          secondary={
            <>
              <span className="font-semibold text-brand">{r.id}</span> · {r.company}
            </>
          }
        />
      ),
    },
    {
      key: "contactPerson",
      header: "Contact",
      cell: (r) => (
        <CellStack
          primary={r.contactPerson}
          secondary={
            <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="whitespace-nowrap hover:underline">
              {r.phone}
            </a>
          }
        />
      ),
    },
    {
      key: "email",
      header: "Email",
      cell: (r) =>
        r.email ? (
          <a href={`mailto:${r.email}`} className="break-all hover:underline">
            {r.email}
          </a>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: "category",
      header: "Category / terms",
      cell: (r) => <CellStack primary={r.category} secondary={r.paymentTerms} />,
    },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <DataTable
      columns={columns}
      rows={pageRows}
      getRowId={(r) => r.id}
      minWidth={760}
      toolbar={
        <FilterBar
          searchPlaceholder="Search by ID, name, company, contact, phone or email"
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
          actions={
            <Button href="/suppliers/new" icon={<Plus className="size-4" aria-hidden="true" />}>
              Add supplier
            </Button>
          }
        />
      }
      actions={(r) => (
        <div className="inline-flex gap-1.5">
          <IconButton label={`View ${r.name}`} icon={<Eye className="size-4" />} onClick={() => router.push(`/suppliers/${r.id}`)} />
          <IconButton label={`Edit ${r.name}`} icon={<Pencil className="size-4" />} onClick={() => router.push(`/suppliers/${r.id}/edit`)} />
        </div>
      )}
      footer={<Pagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} noun="suppliers" onPageChange={setPage} />}
      emptyMessage={
        rows.length === 0
          ? "No suppliers yet. Click “Add supplier” to add your first one."
          : "No suppliers match your search or filters. Try clearing the filters."
      }
    />
  );
}