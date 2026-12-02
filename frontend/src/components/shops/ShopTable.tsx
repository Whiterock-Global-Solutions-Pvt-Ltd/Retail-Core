"use client";

import { useMemo, useState, useSyncExternalStore,type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Power, Trash2 } from "lucide-react";
import {
  useApp,
  Button,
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
import { formatDays, formatTime, isOpenAt, type ShopRecord, type ShopStatus } from "@/lib/shops";

const PAGE_SIZE = 10;
const EMPTY_FILTERS: Record<string, string> = { shop: "all" };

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
  const allowed = useApp().access("shops");
  const router = useRouter();
  const now = useNow();
  const [rows, setRows] = useState(initialRows);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<ShopRecord | null>(null);
  const [toToggle, setToToggle] = useState<ShopRecord | null>(null);

  const filterDefs: FilterDef[] = [
    {
      name: "shop",
      label: "Business / Shop",
      options: optionsFrom(rows.map((r) => r.name)),
    },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (filters.shop === "all" || r.name === filters.shop) &&
        (!q || [r.id, r.name, r.manager, r.phone].some((v) => v.toLowerCase().includes(q))),
    );
  }, [rows, search, filters]);

  // Never show an empty page after deleting or filtering
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const activeCount = rows.filter((r) => r.status === "Active").length;
  const openNowCount = now ? rows.filter((r) => isOpenAt(r, now)).length : "–";

  // Click anywhere on a row → open the shop details page
  function handleRowClick(e: MouseEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;

    // Let links and buttons (Shop ID link, phone, Edit, Power, Delete) work normally
    if (target.closest("a, button, input, select, textarea, label")) return;

    // Don't navigate if the user is selecting text
    if (window.getSelection()?.toString()) return;

    const tr = target.closest("tbody tr");
    if (!tr?.parentElement) return;

    const index = Array.from(tr.parentElement.children).indexOf(tr);
    const row = pageRows[index];

    if (row) router.push(`/shops/${row.id}`);
  }
  const columns: Column<ShopRecord>[] = [
    {
      key: "id",
      header: "Shop ID",
      cell: (r) => (
        <Link href={`/shops/${r.id}`} className="font-semibold text-brand hover:text-brand-hover hover:underline">
          {r.id}
        </Link>
      ),
    },
    { key: "name", header: "Business / Shop", },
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
    // Less important on smaller desktops: shown from 1280px / 1536px, and always in the shop details
    { key: "workingDays", header: "Working Days", hideBelow: "2xl", cell: (r) => <span className="whitespace-nowrap">{formatDays(r.workingDays)}</span> },
    { key: "openingTime", header: "Opens", hideBelow: "xl", cell: (r) => <span className="whitespace-nowrap">{formatTime(r.openingTime)}</span> },
    { key: "closingTime", header: "Closes", hideBelow: "xl", cell: (r) => <span className="whitespace-nowrap">{formatTime(r.closingTime)}</span> },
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
      <div onClick={handleRowClick}>
        <DataTable
          columns={columns}
          rows={pageRows}
          getRowId={(r) => r.id}
          toolbar={
          <>
            <FilterBar
              searchPlaceholder="Search by shop ID, shop, manager or phone"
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
              allowed.add && (
                <Button href="/shops/new" icon={<Plus className="size-4" aria-hidden="true" />}>
                  Add new shop
                </Button>
              )
            }
            />
          </>
          
          }
          actions={(r) => (
            <div className="inline-flex gap-1.5">
              {/*<IconButton label={`View ${r.name}`} icon={<Eye className="size-4" />} onClick={() => router.push(`/shops/${r.id}`)} /> */}
              {allowed.edit && (
                <>
                  <IconButton label={`Edit ${r.name}`} icon={<Pencil className="size-4" />} onClick={() => router.push(`/shops/${r.id}/edit`)} />
                  <IconButton
                    label={r.status === "Active" ? `Deactivate ${r.name}` : `Activate ${r.name}`}
                    icon={<Power className="size-4" />}
                    onClick={() => setToToggle(r)}
                  />
                </>
              )}
              {allowed.delete && (
                <IconButton label={`Delete ${r.name}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(r)} />
              )}
            </div>
          )}
          footer={<Pagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} noun="shops" onPageChange={setPage} />}
          emptyMessage={
            rows.length === 0
              ? "No shops yet. Click “Add new shop” to create your first branch."
              : "No shops match your search or filters. Try clearing the filters."
          }
        />
      </div>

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
        message={`${toDelete?.name ?? ""} (${toDelete?.id ?? ""}) will be removed. Sales, stock and staff records linked to it are kept for history. If the shop is only closed for a while, deactivate it instead.`}
        confirmLabel="Delete shop"
        danger
      />
    </>
  );
}