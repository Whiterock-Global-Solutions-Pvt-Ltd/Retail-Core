"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Power, Trash2 } from "lucide-react";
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
  type Column,
  type FilterDef,
} from "@/components";
import { cn, formatDate } from "@/lib/utils";
import { formatTime, isOpenAt, type ShopRecord, type ShopStatus } from "@/lib/shops";

const PAGE_SIZE = 10;
const EMPTY_FILTERS: Record<string, string> = { business: "all", city: "all", status: "all" };

/** ["Kandy", "Galle", "Kandy"] → All + Galle + Kandy (unique, sorted) */
function optionsFrom(values: string[]) {
  return [{ value: "all", label: "All" }, ...[...new Set(values)].sort().map((v) => ({ value: v, label: v }))];
}

// --- Current time, updated every minute ---------------------------------
// The server snapshot is null, so the HTML from the server and the browser
// match (no hydration error). The real time is only used in the browser.
function subscribeToMinutes(callback: () => void) {
  const id = setInterval(callback, 60_000);
  return () => clearInterval(id);
}
const currentMinute = () => Math.floor(Date.now() / 60_000);
const serverMinute = () => null;

function useNow(): Date | null {
  const minute = useSyncExternalStore(subscribeToMinutes, currentMinute, serverMinute);
  return minute === null ? null : new Date(minute * 60_000);
}
// -------------------------------------------------------------------------

export function ShopTable({ initialRows }: { initialRows: ShopRecord[] }) {
  const router = useRouter();
  const now = useNow();
  const [rows, setRows] = useState(initialRows);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<ShopRecord | null>(null);
  const [toToggle, setToToggle] = useState<ShopRecord | null>(null);

  const filterDefs: FilterDef[] = [
    { name: "business", label: "Business", options: optionsFrom(rows.map((r) => r.business)) },
    { name: "city", label: "City", options: optionsFrom(rows.map((r) => r.city)) },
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
        (filters.city === "all" || r.city === filters.city) &&
        (filters.status === "all" || r.status === filters.status) &&
        (!q || [r.code, r.name, r.business, r.manager, r.phone, r.city].some((v) => v.toLowerCase().includes(q))),
    );
  }, [rows, search, filters]);

  // Never show an empty page after deleting or filtering
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const activeCount = rows.filter((r) => r.status === "Active").length;
  const openNowCount = now ? rows.filter((r) => isOpenAt(r, now)).length : "–";

  const columns: Column<ShopRecord>[] = [
    {
      key: "code",
      header: "Shop code",
      cell: (r) => (
        <Link href={`/shops/${r.id}`} className="font-semibold text-brand hover:text-brand-hover hover:underline">
          {r.code}
        </Link>
      ),
    },
    { key: "name", header: "Business / Shop", cell: (r) => <CellStack primary={r.name} secondary={r.business} /> },
    { key: "manager", header: "Branch manager" },
    {
      key: "phone",
      header: "Contact",
      cell: (r) => (
        <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="whitespace-nowrap hover:underline">
          {r.phone}
        </a>
      ),
    },
    { key: "openingTime", header: "Opens", cell: (r) => <span className="whitespace-nowrap">{formatTime(r.openingTime)}</span> },
    { key: "closingTime", header: "Closes", cell: (r) => <span className="whitespace-nowrap">{formatTime(r.closingTime)}</span> },
    {
      key: "status",
      header: "Status",
      cell: (r) => {
        const open = now ? isOpenAt(r, now) : null;
        return (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge status={r.status} />
            {open !== null && r.status === "Active" && (
              <span className={cn("whitespace-nowrap text-xs", open ? "text-green-700" : "text-muted")}>
                {open ? "● Open now" : "Closed now"}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "createdAt",
      header: "Created",
      cell: (r) => <CellStack primary={formatDate(r.createdAt)} secondary={`by ${r.createdBy}`} />,
    },
  ];

  function confirmToggle() {
    if (!toToggle) return;
    const next: ShopStatus = toToggle.status === "Active" ? "Inactive" : "Active";
    // TODO: PATCH /api/shops/{id}/ with { status: next }, then router.refresh()
    setRows((prev) => prev.map((r) => (r.id === toToggle.id ? { ...r, status: next } : r)));
  }

  function confirmDelete() {
    if (!toDelete) return;
    // TODO: DELETE /api/shops/{id}/, then router.refresh()
    setRows((prev) => prev.filter((r) => r.id !== toDelete.id));
  }

  const deactivating = toToggle?.status === "Active";

  return (
    <>
      <StatGrid>
        <StatCard label="Total shops" value={rows.length} />
        <StatCard label="Active" value={activeCount} tone="success" />
        <StatCard label="Inactive" value={rows.length - activeCount} />
        <StatCard label="Open right now" value={openNowCount} />
      </StatGrid>

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(r) => r.id}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by code, shop, manager, phone or city"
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
            <IconButton label={`View ${r.name}`} icon={<Eye className="size-4" />} onClick={() => router.push(`/shops/${r.id}`)} />
            <IconButton label={`Edit ${r.name}`} icon={<Pencil className="size-4" />} onClick={() => router.push(`/shops/${r.id}/edit`)} />
            <IconButton
              label={r.status === "Active" ? `Deactivate ${r.name}` : `Activate ${r.name}`}
              icon={<Power className="size-4" />}
              onClick={() => setToToggle(r)}
            />
            <IconButton label={`Delete ${r.name}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(r)} />
          </div>
        )}
        footer={<Pagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} noun="shops" onPageChange={setPage} />}
        emptyMessage={
          rows.length === 0
            ? "No shops yet. Click “Add new shop” to create your first branch."
            : "No shops match your search or filters. Try clearing the filters."
        }
      />

      {/* ConfirmDialog calls onConfirm and then onClose, so state is reset automatically */}
      <ConfirmDialog
        open={toToggle !== null}
        onClose={() => setToToggle(null)}
        onConfirm={confirmToggle}
        title={deactivating ? "Deactivate shop?" : "Activate shop?"}
        message={
          deactivating
            ? `${toToggle?.name ?? ""} will be hidden from sales entry and staff can't submit daily reports for it. You can activate it again at any time.`
            : `${toToggle?.name ?? ""} will be available again for sales entry and daily reports.`
        }
        confirmLabel={deactivating ? "Deactivate" : "Activate"}
        danger={deactivating}
      />

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete shop?"
        message={`${toDelete?.name ?? ""} (${toDelete?.code ?? ""}) will be removed. Sales, stock and staff records linked to it are kept for history. If the shop is only closed for a while, deactivate it instead.`}
        confirmLabel="Delete shop"
        danger
      />
    </>
  );
}