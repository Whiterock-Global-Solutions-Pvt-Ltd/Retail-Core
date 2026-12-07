"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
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
import { useToday } from "@/lib/utils/use-today";
import { deleteAsset, saveAsset } from "@/lib/property/actions";
import {
  ASSET_STATUSES,
  ASSET_TONE,
  ASSET_TYPES,
  EXPIRY_WARNING_DAYS,
  daysUntil,
  type AssetStatus,
  type MaintenanceRequest,
  type PropertyAsset,
  type PropertyAttachment,
} from "@/lib/property";
import { AttachmentCount, AttachmentsField, PropertyTabs, ShopSelect, Suggestions, usePropertyScope } from "./PropertyParts";

import { useApp } from "@/components/providers/AppProvider";
const PAGE_SIZE = 10;
const EMPTY: Record<string, string> = { shop: "all", type: "all", status: "all" };
const withAll = (values: { value: string; label: string }[]) => [{ value: "all", label: "All" }, ...values];

interface AssetsViewProps {
  assets: PropertyAsset[];
  maintenance: MaintenanceRequest[];
}

/** Building asset registry: equipment and fixtures in each shop, who looks after them and their documents. */
export function AssetsView({ assets, maintenance }: AssetsViewProps) {
  const router = useRouter();
  const today = useToday();
  const allowed = useApp().access("property.assets");
  const { inView, scopedShops, shopName, manyShops } = usePropertyScope();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<PropertyAsset | "new" | null>(null);
  const [toDelete, setToDelete] = useState<PropertyAsset | null>(null);
  const [flash, setFlash] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const scoped = assets.filter(inView);
  const openRequests = (id: string) =>
    maintenance.filter((m) => m.assetId === id && (m.status === "Pending" || m.status === "In progress")).length;
  const types = [...new Set(scoped.map((a) => a.type))].sort();

  const q = search.trim().toLowerCase();
  const filtered = scoped.filter(
    (a) =>
      (filters.shop === "all" || a.shopId === filters.shop) &&
      (filters.type === "all" || a.type === filters.type) &&
      (filters.status === "all" || a.status === filters.status) &&
      (!q ||
        `${a.id} ${a.name} ${a.location} ${a.type} ${a.assignedTo ?? ""} ${a.serialNumber ?? ""}`
          .toLowerCase()
          .includes(q)),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);


  const filterDefs: FilterDef[] = [
    ...(manyShops
      ? [{ name: "shop", label: "Shop", options: withAll(scopedShops.map((s) => ({ value: s.id, label: s.name }))) }]
      : []),
    { name: "type", label: "Type", options: withAll(types.map((t) => ({ value: t, label: t }))) },
    { name: "status", label: "Status", options: withAll(ASSET_STATUSES.map((s) => ({ value: s, label: s }))) },
  ];

  const columns: Column<PropertyAsset>[] = [
    {
      key: "name",
      header: "Asset",
      cell: (a) => <CellStack primary={<span className="font-semibold">{a.name}</span>} secondary={`${a.id} · ${a.type}`} />,
    },
    {
      key: "location",
      header: manyShops ? "Shop / location" : "Location",
      cell: (a) => (manyShops ? <CellStack primary={shopName(a.shopId)} secondary={a.location} /> : a.location),
    },
    {
      key: "assignedTo",
      header: "Looked after by",
      hideBelow: "xl",
      cell: (a) => (a.assignedTo ? <CellStack primary={a.assignedTo} secondary={a.contact} /> : <span className="text-muted">Unassigned</span>),
    },
    {
      key: "warranty",
      header: "Warranty",
      hideBelow: "2xl",
      cell: (a) => {
        if (!a.warrantyExpiry) return <span className="text-muted">—</span>;
        const left = today ? daysUntil(a.warrantyExpiry, today) : null;
        return (
          <CellStack
            primary={<span className="whitespace-nowrap">{formatDate(a.warrantyExpiry)}</span>}
            secondary={left === null ? undefined : left < 0 ? "Ended" : left <= EXPIRY_WARNING_DAYS ? `Ends in ${left} days` : undefined}
          />
        );
      },
    },
    { key: "documents", header: "Documents", hideBelow: "lg", cell: (a) => <AttachmentCount files={a.documents} /> },
    {
      key: "requests",
      header: "Open requests",
      align: "right",
      cell: (a) => {
        const n = openRequests(a.id);
        return n ? <span className="font-semibold text-amber-700">{n}</span> : <span className="text-muted">0</span>;
      },
    },
    { key: "status", header: "Status", cell: (a) => <Badge tone={ASSET_TONE[a.status]}>{a.status}</Badge> },
  ];

  function exportCsv() {
    downloadCsv("property-assets.csv", [
      ["Asset ID", "Name", "Type", "Shop", "Location", "Looked after by", "Contact", "Serial number", "Warranty ends", "Status", "Documents"],
      ...filtered.map((a) => [
        a.id,
        a.name,
        a.type,
        shopName(a.shopId),
        a.location,
        a.assignedTo ?? "",
        a.contact ?? "",
        a.serialNumber ?? "",
        a.warrantyExpiry ?? "",
        a.status,
        a.documents.map((d) => d.name).join("; "),
      ]),
    ]);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const result = await deleteAsset(toDelete.id);
    setFlash(result.ok ? { tone: "success", text: `${toDelete.name} deleted.` } : { tone: "danger", text: result.error });
    if (result.ok) router.refresh();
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
              Add asset
            </Button>
          )
        }
      />

      {flash && <Alert tone={flash.tone}>{flash.text}</Alert>}

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(a) => a.id}
        minWidth={900}
        actions={(a) => (
          <div className="inline-flex gap-1.5">
            {allowed.edit && (
            <IconButton
              label={`Edit ${a.name}`}
              icon={<Pencil className="size-4" />}
              onClick={() => {
                setFlash(null);
                setEditing(a);
              }}
            />
            )}
            {allowed.delete && (
              <IconButton label={`Delete ${a.name}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(a)} />
            )}
          </div>
        )}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by name, ID, location, type or person"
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
        footer={<Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} noun="assets" onPageChange={setPage} />}
        emptyMessage={scoped.length ? "No assets match these filters." : "No assets registered yet. Add the first one."}
      />

      {editing && (
        <AssetDrawer
          asset={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setFlash({ tone: "success", text });
            router.refresh();
          }}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete asset?"
        message={`“${toDelete?.name ?? ""}” and its document list will be removed. Assets with maintenance history can only be marked as Retired.`}
        confirmLabel="Delete asset"
        danger
      />
    </>
  );
}

/** Add or edit an asset. Mount it only while open, so the form starts fresh. */
function AssetDrawer({ asset, onClose, onSaved }: { asset?: PropertyAsset; onClose: () => void; onSaved: (message: string) => void }) {
  const { defaultShopId } = usePropertyScope();
  const [shopId, setShopId] = useState(asset?.shopId ?? defaultShopId);
  const [name, setName] = useState(asset?.name ?? "");
  const [type, setType] = useState(asset?.type ?? "");
  const [location, setLocation] = useState(asset?.location ?? "");
  const [assignedTo, setAssignedTo] = useState(asset?.assignedTo ?? "");
  const [contact, setContact] = useState(asset?.contact ?? "");
  const [serialNumber, setSerialNumber] = useState(asset?.serialNumber ?? "");
  const [warrantyExpiry, setWarrantyExpiry] = useState(asset?.warrantyExpiry ?? "");
  const [status, setStatus] = useState<AssetStatus>(asset?.status ?? "Operational");
  const [notes, setNotes] = useState(asset?.notes ?? "");
  const [documents, setDocuments] = useState<PropertyAttachment[]>(asset?.documents ?? []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const result = await saveAsset({
      id: asset?.id,
      shopId,
      name,
      type,
      location,
      assignedTo,
      contact,
      serialNumber,
      warrantyExpiry,
      status,
      notes,
      documents,
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved(asset ? `${result.id} updated.` : `${result.id}: ${name.trim()} registered.`);
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={asset ? `Edit ${asset.id}` : "Add property asset"}
      description="Equipment and fixtures in the shop building, such as air conditioning, fridges, lifts or fire systems."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="asset-form" disabled={saving}>
            {saving ? "Saving…" : asset ? "Save changes" : "Register asset"}
          </Button>
        </>
      }
    >
      <form id="asset-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div className="col-span-full">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        <ShopSelect value={shopId} onChange={setShopId} />
        <TextField label="Asset name" name="name" required full placeholder="e.g. Main floor air conditioning" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Asset type" name="type" list="asset-types" placeholder="e.g. HVAC, Electrical" value={type} onChange={(e) => setType(e.target.value)} />
        <Suggestions id="asset-types" options={ASSET_TYPES} />
        <SelectField label="Status" name="status" value={status} onChange={(e) => setStatus(e.target.value as AssetStatus)} options={ASSET_STATUSES} />
        <TextField label="Location / floor" name="location" required full placeholder="e.g. Ground floor, back store" value={location} onChange={(e) => setLocation(e.target.value)} />
        <TextField label="Looked after by" name="assignedTo" placeholder="Person or service company" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} />
        <TextField label="Contact number" name="contact" type="tel" placeholder="e.g. 077 123 4567" value={contact} onChange={(e) => setContact(e.target.value)} />
        <TextField label="Serial / model number" name="serial" placeholder="Optional" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} />
        <TextField label="Warranty ends" name="warranty" type="date" value={warrantyExpiry} onChange={(e) => setWarrantyExpiry(e.target.value)} />
        <TextAreaField label="Notes" name="notes" rows={2} placeholder="Service instructions or other details" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <AttachmentsField
            label="Manuals / warranties"
            value={documents}
            onChange={setDocuments}
            saved={asset?.documents.map((d) => d.name)}
          />
      </form>
    </Drawer>
  );
}
