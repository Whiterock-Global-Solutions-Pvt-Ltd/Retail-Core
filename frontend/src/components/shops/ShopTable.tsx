"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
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
  type Column,
  type FilterDef,
} from "@/components";
import { formatDays, formatTime, isOpenAt, platformLabel, type ShopRecord, type ShopStatus } from "@/lib/shops";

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

export function ShopTable({
  initialRows,
  supplierNames = {},
}: {
  initialRows: ShopRecord[];
  /** Supplier ID → name, for the Suppliers & deliveries column. */
  supplierNames?: Record<string, string>;
}) {
  const allowed = useApp().access("shops");
  const router = useRouter();
  const now = useNow();
  const [rows, setRows] = useState(initialRows);
  // After a save the server sends fresh rows: show them (React's "adjust state when a prop changes" pattern)
  const [prevInitial, setPrevInitial] = useState(initialRows);
  if (initialRows !== prevInitial) {
    setPrevInitial(initialRows);
    setRows(initialRows);
  }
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
        (!q ||
          [r.id, r.name, r.business, r.manager, r.phone, r.email ?? "", r.city, r.address ?? ""].some((v) =>
            v.toLowerCase().includes(q),
          )),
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
      key: "id",
      header: "Shop ID",
      cell: (r) => (
        <Link href={`/shops/${r.id}`} className="whitespace-nowrap font-semibold text-brand hover:text-brand-hover hover:underline">
          {r.id}
        </Link>
      ),
    },
    {
      key: "name",
      header: "Business / Shop",
      cell: (r) => <CellStack primary={r.name} secondary={r.business} />,
    },
    { key: "manager", header: "Branch manager" },
    {
      key: "phone",
      header: "Contact",
      cell: (r) => (
        <CellStack
          primary={
            <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="whitespace-nowrap font-normal hover:underline">
              {r.phone}
            </a>
          }
          secondary={r.otherPhones?.length ? `+${r.otherPhones.length} more number${r.otherPhones.length === 1 ? "" : "s"}` : undefined}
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
      key: "address",
      header: "Address",
      hideBelow: "xl",
      cell: (r) =>
        r.address || r.postalCode ? (
          <CellStack primary={<span className="font-normal">{r.address || "—"}</span>} secondary={[r.city, r.postalCode].filter(Boolean).join(" ") || undefined} />
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: "customerDelivery",
      header: "Customer delivery",
      hideBelow: "lg",
      cell: (r) =>
        r.delivery?.customerDelivery && r.delivery.platforms.length ? (
          <span>{r.delivery.platforms.map(platformLabel).join(", ")}</span>
        ) : (
          <span className="text-muted">{r.delivery?.customerDelivery ? "Yes" : "No"}</span>
        ),
    },
    {
      key: "supplierDelivery",
      header: "Suppliers & deliveries",
      hideBelow: "xl",
      cell: (r) => {
        const names = (r.supplierIds ?? []).map((id) => supplierNames[id] ?? id);
        const days = r.delivery?.supplierDays.length ? formatDays(r.delivery.supplierDays) : "";
        const window =
          r.delivery?.receiveFrom && r.delivery.receiveTo ? `${formatTime(r.delivery.receiveFrom)} – ${formatTime(r.delivery.receiveTo)}` : "";
        if (!names.length && !days) return <span className="text-muted">—</span>;
        return (
          <CellStack
            primary={<span className="font-normal">{names.length ? names.join(", ") : "No suppliers linked"}</span>}
            secondary={[days, window].filter(Boolean).join(" · ") || undefined}
          />
        );
      },
    },
    {
      key: "waste",
      header: "Waste",
      hideBelow: "2xl",
      cell: (r) =>
        r.waste?.method ? (
          <CellStack
            primary={<span className="font-normal">{r.waste.method}</span>}
            secondary={[r.waste.provider, r.waste.frequency].filter(Boolean).join(" · ") || undefined}
          />
        ) : (
          <span className="text-muted">—</span>
        ),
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
      <div>
        <DataTable
          columns={columns}
          rows={pageRows}
          getRowId={(r) => r.id}
          rowHref={(r) => `/shops/${r.id}`}
          minWidth={1200}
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
              {allowed.edit && (
                <>
                  <IconButton label={`Edit ${r.name}`} icon={<Pencil className="size-4" />} onClick={() => router.push(`/shops/${r.id}?edit=1`)} />
                  <IconButton
                    label={r.status === "Active" ? `Active – click to deactivate ${r.name}` : `Inactive – click to activate ${r.name}`}
                    icon={<Power className="size-4" />}
                    // Green = active, red = inactive
                    className={
                      r.status === "Active"
                        ? "border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                        : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                    }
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