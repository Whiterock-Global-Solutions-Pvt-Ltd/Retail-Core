"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Pencil, Plus, TriangleAlert, X } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  CellStack,
  ConfirmDialog,
  DataTable,
  FilterBar,
  IconButton,
  Pagination,
  SelectField,
  TextAreaField,
  TextField,
  type Column,
  type FilterDef,
} from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { formatDate } from "@/lib/utils";
import { downloadCsv } from "@/lib/utils/csv";
import { todayLocal } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
import { saveWasteCollection, setWasteStatus } from "@/lib/property/actions";
import {
  WASTE_STATUSES,
  WASTE_TONE,
  WASTE_TYPES,
  type WasteCollection,
  type WasteStatus,
  type WasteType,
} from "@/lib/property";
import { PropertyTabs, ShopSelect, usePropertyScope } from "./PropertyParts";

import { useApp } from "@/components/providers/AppProvider";
const PAGE_SIZE = 10;
const EMPTY: Record<string, string> = { shop: "all", wasteType: "all", status: "all" };
const withAll = (values: { value: string; label: string }[]) => [{ value: "all", label: "All" }, ...values];

/**
 * Waste collection schedule: pick-ups booked for each shop and whether they happened.
 * `frequencies`: each shop's collection frequency, from Shop Management › Waste Management (shop ID → "Weekly"…).
 */
export function WasteView({
  collections,
  frequencies = {},
}: {
  collections: WasteCollection[];
  frequencies?: Record<string, string>;
}) {
  const router = useRouter();
  const today = useToday();
  const allowed = useApp().access("property.waste");
  const { inView, scopedShops, shopName, manyShops } = usePropertyScope();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<WasteCollection | "new" | null>(null);
  const [cancelling, setCancelling] = useState<WasteCollection | null>(null);
  const [flash, setFlash] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const scoped = collections.filter(inView);
  const q = search.trim().toLowerCase();
  const filtered = scoped.filter(
    (w) =>
      (filters.shop === "all" || w.shopId === filters.shop) &&
      (filters.wasteType === "all" || w.wasteType === filters.wasteType) &&
      (filters.status === "all" || w.status === filters.status) &&
      (!q || `${w.id} ${w.contactName} ${w.phone} ${w.address} ${w.collector ?? ""}`.toLowerCase().includes(q)),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);


  const filterDefs: FilterDef[] = [
    ...(manyShops
      ? [{ name: "shop", label: "Shop", options: withAll(scopedShops.map((s) => ({ value: s.id, label: s.name }))) }]
      : []),
    { name: "wasteType", label: "Waste type", options: withAll(WASTE_TYPES.map((t) => ({ value: t, label: t }))) },
    { name: "status", label: "Status", options: withAll(WASTE_STATUSES.map((s) => ({ value: s, label: s }))) },
  ];

  const columns: Column<WasteCollection>[] = [
    {
      key: "date",
      header: "Pick-up",
      cell: (w) => (
        <CellStack primary={<span className="whitespace-nowrap font-semibold">{formatDate(w.date)}</span>} secondary={`${w.id} · ${w.wasteType}`} />
      ),
    },
    {
      key: "address",
      header: manyShops ? "Shop / collection point" : "Collection point",
      cell: (w) => <CellStack primary={manyShops ? shopName(w.shopId) : w.address} secondary={manyShops ? w.address : w.notes} />,
    },
    { key: "collector", header: "Collector", hideBelow: "xl", cell: (w) => w.collector ?? <span className="text-muted">—</span> },
    {
      key: "frequency",
      header: "Frequency",
      hideBelow: "lg",
      cell: (w) => frequencies[w.shopId] ?? <span className="text-muted">—</span>,
    },
    { key: "contact", header: "Contact", cell: (w) => <CellStack primary={w.contactName} secondary={w.phone} /> },
    {
      key: "status",
      header: "Status",
      cell: (w) =>
        today && w.status === "Scheduled" && w.date < today ? (
          <CellStack primary={<Badge tone="warning">To confirm</Badge>} secondary="Date has passed" />
        ) : (
          <Badge tone={WASTE_TONE[w.status]}>{w.status}</Badge>
        ),
    },
  ];

  async function changeStatus(w: WasteCollection, status: WasteStatus) {
    const result = await setWasteStatus(w.id, status);
    if (!result.ok) return setFlash({ tone: "danger", text: result.error });
    setFlash({ tone: "success", text: `${w.id} (${formatDate(w.date)}) marked as ${status.toLowerCase()}.` });
    router.refresh();
  }

  function exportCsv() {
    downloadCsv("waste-collections.csv", [
      ["Collection ID", "Pick-up date", "Shop", "Waste type", "Collector", "Frequency", "Contact", "Phone", "Address", "Status", "Notes"],
      ...filtered.map((w) => [
        w.id,
        w.date,
        shopName(w.shopId),
        w.wasteType,
        w.collector ?? "",
        frequencies[w.shopId] ?? "",
        w.contactName,
        w.phone,
        w.address,
        w.status,
        w.notes ?? "",
      ]),
    ]);
  }

  return (
    <>
      <PropertyTabs
        actions={
          allowed.add && (
            <Button
              icon={<Plus className="size-4" aria-hidden="true" />}
              onClick={() => {
                setFlash(null);
                setEditing("new");
              }}
            >
              Schedule collection
            </Button>
          )
        }
      />

      {flash && <Alert tone={flash.tone}>{flash.text}</Alert>}

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(w) => w.id}
        minWidth={820}
        actions={(w) => {
          const due = allowed.edit && !!today && w.status === "Scheduled" && w.date <= today;
          return (
            <div className="inline-flex gap-1.5">
              {due && (
                <>
                  <IconButton label={`Mark ${w.id} collected`} icon={<Check className="size-4" />} onClick={() => changeStatus(w, "Collected")} />
                  <IconButton label={`Mark ${w.id} missed`} icon={<TriangleAlert className="size-4" />} onClick={() => changeStatus(w, "Missed")} />
                </>
              )}
              {w.status === "Scheduled" && (
                <>
                  {allowed.edit && (
                  <IconButton
                    label={`Edit ${w.id}`}
                    icon={<Pencil className="size-4" />}
                    onClick={() => {
                      setFlash(null);
                      setEditing(w);
                    }}
                  />
                  )}
                  {allowed.delete && (
                    <IconButton label={`Cancel ${w.id}`} tone="danger" icon={<X className="size-4" />} onClick={() => setCancelling(w)} />
                  )}
                </>
              )}
            </div>
          );
        }}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by ID, contact, phone, address or collector"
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
        footer={<Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} noun="collections" onPageChange={setPage} />}
        emptyMessage={scoped.length ? "No collections match these filters." : "No waste collections scheduled yet."}
      />

      {editing && (
        <WasteDrawer
          collection={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setFlash({ tone: "success", text });
            router.refresh();
          }}
        />
      )}

      <ConfirmDialog
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        onConfirm={() => cancelling && changeStatus(cancelling, "Cancelled")}
        title="Cancel collection?"
        message={`The ${cancelling ? formatDate(cancelling.date) : ""} pick-up will be marked as cancelled. Remember to tell the collector.`}
        confirmLabel="Cancel collection"
        danger
      />
    </>
  );
}

/** Schedule or edit a pick-up. Mount it only while open, so the form starts fresh and "today" is read in the browser. */
function WasteDrawer({
  collection,
  onClose,
  onSaved,
}: {
  collection?: WasteCollection;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { defaultShopId } = usePropertyScope();
  const [shopId, setShopId] = useState(collection?.shopId ?? defaultShopId);
  const [date, setDate] = useState(collection?.date ?? todayLocal);
  const [wasteType, setWasteType] = useState<WasteType>(collection?.wasteType ?? "General");
  const [collector, setCollector] = useState(collection?.collector ?? "");
  const [contactName, setContactName] = useState(collection?.contactName ?? "");
  const [phone, setPhone] = useState(collection?.phone ?? "");
  const [address, setAddress] = useState(collection?.address ?? "");
  const [notes, setNotes] = useState(collection?.notes ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const result = await saveWasteCollection({
      id: collection?.id,
      shopId,
      date,
      wasteType,
      collector,
      contactName,
      phone,
      address,
      notes,
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved(collection ? `${result.id} updated.` : `${result.id}: ${wasteType.toLowerCase()} pick-up scheduled for ${formatDate(date)}.`);
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={collection ? `Edit ${collection.id}` : "Schedule waste collection"}
      description="Book a pick-up with the council or a private collector."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="waste-form" disabled={saving}>
            {saving ? "Saving…" : collection ? "Save changes" : "Schedule collection"}
          </Button>
        </>
      }
    >
      <form id="waste-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div className="col-span-full">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        <ShopSelect value={shopId} onChange={setShopId} />
        <TextField label="Pick-up date" name="date" type="date" required min={collection ? undefined : todayLocal()} value={date} onChange={(e) => setDate(e.target.value)} />
        <SelectField label="Waste type" name="wasteType" value={wasteType} onChange={(e) => setWasteType(e.target.value as WasteType)} options={WASTE_TYPES} />
        <TextField label="Collector" name="collector" full placeholder="e.g. Municipal Council, private company" value={collector} onChange={(e) => setCollector(e.target.value)} />
        <TextField label="Contact name" name="contactName" required placeholder="e.g. Shop manager" value={contactName} onChange={(e) => setContactName(e.target.value)} />
        <TextField label="Phone number" name="phone" type="tel" required placeholder="e.g. 077 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <TextField label="Collection address" name="address" required full placeholder="Full address or collection point" value={address} onChange={(e) => setAddress(e.target.value)} />
        <TextAreaField label="Notes" name="notes" rows={2} placeholder="e.g. Large items, hazardous waste, number of bins" value={notes} onChange={(e) => setNotes(e.target.value)} />
        {wasteType === "Hazardous" && (
          <div className="col-span-full">
            <Alert tone="warning">Hazardous waste (chemicals, batteries, bulbs) must go to a licensed collector. Keep the disposal receipt.</Alert>
          </div>
        )}
      </form>
    </Drawer>
  );
}
