"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Pencil, Play, Plus, X } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  CellStack,
  ConfirmDialog,
  DataTable,
  FilterBar,
  IconButton,
  Modal,
  Pagination,
  SelectField,
  TextAreaField,
  TextField,
  type Column,
  type FilterDef,
} from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { formatCurrency, formatDate } from "@/lib/utils";
import { downloadCsv } from "@/lib/utils/csv";
import { todayLocal } from "@/lib/utils/dates";
import { saveMaintenanceRequest, setMaintenanceStatus } from "@/lib/property/actions";
import {
  MAINTENANCE_PRIORITIES,
  MAINTENANCE_STATUSES,
  MAINTENANCE_TONE,
  PRIORITY_TONE,
  type MaintenancePriority,
  type MaintenanceRequest,
  type MaintenanceStatus,
  type PropertyAsset,
} from "@/lib/property";
import { PropertyTabs, ShopSelect, usePropertyScope } from "./PropertyParts";

import { useApp } from "@/components/providers/AppProvider";
const PAGE_SIZE = 10;
const EMPTY: Record<string, string> = { shop: "all", priority: "all", status: "open" };
const withAll = (values: { value: string; label: string }[]) => [{ value: "all", label: "All" }, ...values];
const isOpen = (m: MaintenanceRequest) => m.status === "Pending" || m.status === "In progress";
/** Urgent first, then newest */
const PRIORITY_ORDER: Record<MaintenancePriority, number> = { Urgent: 0, Medium: 1, Low: 2 };

interface MaintenanceViewProps {
  requests: MaintenanceRequest[];
  assets: PropertyAsset[];
}

/** Maintenance requests: issues reported in each shop, who is fixing them and what it cost. */
export function MaintenanceView({ requests, assets }: MaintenanceViewProps) {
  const router = useRouter();
  const allowed = useApp().access("property.maintenance");
  const { inView, scopedShops, shopName, manyShops } = usePropertyScope();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<MaintenanceRequest | "new" | null>(null);
  const [completing, setCompleting] = useState<MaintenanceRequest | null>(null);
  const [cancelling, setCancelling] = useState<MaintenanceRequest | null>(null);
  const [flash, setFlash] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const assetOf = (id?: string) => assets.find((a) => a.id === id);
  const scoped = requests.filter(inView);
  const q = search.trim().toLowerCase();
  const filtered = scoped
    .filter(
      (m) =>
        (filters.shop === "all" || m.shopId === filters.shop) &&
        (filters.priority === "all" || m.priority === filters.priority) &&
        (filters.status === "all" || (filters.status === "open" ? isOpen(m) : m.status === filters.status)) &&
        (!q ||
          `${m.id} ${m.issue} ${m.location ?? ""} ${assetOf(m.assetId)?.name ?? ""} ${m.technician ?? ""} ${m.reportedBy}`
            .toLowerCase()
            .includes(q)),
    )
    .sort((a, b) => (isOpen(a) && isOpen(b) ? PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] : 0) || b.date.localeCompare(a.date));

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);


  const filterDefs: FilterDef[] = [
    ...(manyShops
      ? [{ name: "shop", label: "Shop", options: withAll(scopedShops.map((s) => ({ value: s.id, label: s.name }))) }]
      : []),
    { name: "priority", label: "Priority", options: withAll(MAINTENANCE_PRIORITIES.map((p) => ({ value: p, label: p }))) },
    {
      name: "status",
      label: "Status",
      options: [{ value: "open", label: "Open (pending + in progress)" }, ...withAll(MAINTENANCE_STATUSES.map((s) => ({ value: s, label: s })))],
    },
  ];

  const columns: Column<MaintenanceRequest>[] = [
    {
      key: "issue",
      header: "Issue",
      cell: (m) => (
        <CellStack
          primary={<span className="font-semibold">{m.issue}</span>}
          secondary={`${m.id} · ${formatDate(m.date)} · by ${m.reportedBy}`}
        />
      ),
    },
    {
      key: "where",
      header: "Asset / location",
      cell: (m) => {
        const asset = assetOf(m.assetId);
        return <CellStack primary={asset?.name ?? m.location ?? "—"} secondary={manyShops ? shopName(m.shopId) : asset?.location} />;
      },
    },
    { key: "priority", header: "Priority", cell: (m) => <Badge tone={PRIORITY_TONE[m.priority]}>{m.priority}</Badge> },
    {
      key: "technician",
      header: "Technician",
      hideBelow: "xl",
      cell: (m) => m.technician ?? <span className="text-muted">Unassigned</span>,
    },
    {
      key: "cost",
      header: "Cost",
      align: "right",
      hideBelow: "lg",
      cell: (m) => (m.cost != null ? <span className="whitespace-nowrap">{formatCurrency(m.cost)}</span> : <span className="text-muted">—</span>),
    },
    {
      key: "status",
      header: "Status",
      cell: (m) => (
        <CellStack
          primary={<Badge tone={MAINTENANCE_TONE[m.status]}>{m.status}</Badge>}
          secondary={m.completedOn ? `on ${formatDate(m.completedOn)}` : undefined}
        />
      ),
    },
  ];

  async function changeStatus(m: MaintenanceRequest, status: MaintenanceStatus, cost?: number | null) {
    const result = await setMaintenanceStatus(m.id, status, cost);
    if (!result.ok) return setFlash({ tone: "danger", text: result.error });
    const verb = status === "In progress" ? "started" : status === "Completed" ? "completed" : "cancelled";
    setFlash({ tone: "success", text: `${m.id} ${verb}: ${m.issue}.` });
    router.refresh();
  }

  function exportCsv() {
    downloadCsv("maintenance-requests.csv", [
      ["Request ID", "Date", "Shop", "Issue", "Asset", "Location", "Priority", "Technician", "Status", "Completed on", "Cost (LKR)", "Reported by"],
      ...filtered.map((m) => [
        m.id,
        m.date,
        shopName(m.shopId),
        m.issue,
        assetOf(m.assetId)?.name ?? "",
        m.location ?? assetOf(m.assetId)?.location ?? "",
        m.priority,
        m.technician ?? "",
        m.status,
        m.completedOn ?? "",
        m.cost != null ? m.cost.toFixed(2) : "",
        m.reportedBy,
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
              Log request
            </Button>
          )
        }
      />

      {flash && <Alert tone={flash.tone}>{flash.text}</Alert>}

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(m) => m.id}
        minWidth={900}
        actions={(m) => (
          <div className="inline-flex gap-1.5">
            {allowed.edit && m.status === "Pending" && (
              <IconButton label={`Start work on ${m.id}`} icon={<Play className="size-4" />} onClick={() => changeStatus(m, "In progress")} />
            )}
            {allowed.edit && isOpen(m) && (
              <IconButton label={`Mark ${m.id} completed`} icon={<Check className="size-4" />} onClick={() => setCompleting(m)} />
            )}
            {allowed.edit && (
            <IconButton
              label={`Edit ${m.id}`}
              icon={<Pencil className="size-4" />}
              onClick={() => {
                setFlash(null);
                setEditing(m);
              }}
            />
            )}
            {allowed.delete && isOpen(m) && (
              <IconButton label={`Cancel ${m.id}`} tone="danger" icon={<X className="size-4" />} onClick={() => setCancelling(m)} />
            )}
          </div>
        )}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by issue, ID, asset, technician or person"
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
              setFilters({ ...EMPTY, status: "all" });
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
        footer={<Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} noun="requests" onPageChange={setPage} />}
        emptyMessage={
          scoped.length
            ? filters.status === "open"
              ? "No open requests. Everything is fixed."
              : "No requests match these filters."
            : "No maintenance requests yet."
        }
      />

      {editing && (
        <MaintenanceDrawer
          request={editing === "new" ? undefined : editing}
          assets={assets}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setFlash({ tone: "success", text });
            router.refresh();
          }}
        />
      )}

      {completing && (
        <CompleteModal
          request={completing}
          onClose={() => setCompleting(null)}
          onConfirm={(cost) => {
            setCompleting(null);
            changeStatus(completing, "Completed", cost);
          }}
        />
      )}

      <ConfirmDialog
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        onConfirm={() => cancelling && changeStatus(cancelling, "Cancelled")}
        title="Cancel request?"
        message={`“${cancelling?.issue ?? ""}” will be marked as cancelled. It stays in the history.`}
        confirmLabel="Cancel request"
        danger
      />
    </>
  );
}

/** Ask for the final cost when a request is completed. */
function CompleteModal({
  request,
  onClose,
  onConfirm,
}: {
  request: MaintenanceRequest;
  onClose: () => void;
  onConfirm: (cost: number | null) => void;
}) {
  const [cost, setCost] = useState(request.cost != null ? String(request.cost) : "");
  const invalid = cost !== "" && !(Number(cost) >= 0);
  return (
    <Modal
      open
      onClose={onClose}
      title="Mark as completed?"
      description={`${request.id}: ${request.issue}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={invalid} onClick={() => onConfirm(cost === "" ? null : Number(cost))}>
            Mark completed
          </Button>
        </>
      }
    >
      <TextField
        label="Final cost (LKR)"
        name="cost"
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        placeholder="Optional"
        value={cost}
        onChange={(e) => setCost(e.target.value)}
        error={invalid ? "Enter a valid amount." : undefined}
        hint="Parts and labour. Leave empty if there was no charge or it isn't known yet."
      />
    </Modal>
  );
}

/** Log or edit a maintenance request. Mount it only while open, so the form starts fresh and "today" is read in the browser. */
function MaintenanceDrawer({
  request,
  assets,
  onClose,
  onSaved,
}: {
  request?: MaintenanceRequest;
  assets: PropertyAsset[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { defaultShopId } = usePropertyScope();
  const [shopId, setShopId] = useState(request?.shopId ?? defaultShopId);
  const [date, setDate] = useState(request?.date ?? todayLocal);
  const [issue, setIssue] = useState(request?.issue ?? "");
  const [assetId, setAssetId] = useState(request?.assetId ?? "");
  const [location, setLocation] = useState(request?.location ?? "");
  const [priority, setPriority] = useState<MaintenancePriority>(request?.priority ?? "Medium");
  const [technician, setTechnician] = useState(request?.technician ?? "");
  const [cost, setCost] = useState(request?.cost != null ? String(request.cost) : "");
  const [notes, setNotes] = useState(request?.notes ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Assets in the chosen shop (retired ones only if already linked)
  const shopAssets = assets.filter((a) => a.shopId === shopId && (a.status !== "Retired" || a.id === assetId));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const result = await saveMaintenanceRequest({
      id: request?.id,
      shopId,
      date,
      issue,
      assetId,
      location,
      priority,
      technician,
      cost: cost === "" ? null : Number(cost),
      notes,
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved(request ? `${result.id} updated.` : `${result.id} logged: ${issue.trim()}.`);
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={request ? `Edit ${request.id}` : "New maintenance request"}
      description="Report something in the shop that needs fixing. Urgent issues on an asset mark it as needing repair."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="maintenance-form" disabled={saving}>
            {saving ? "Saving…" : request ? "Save changes" : "Log request"}
          </Button>
        </>
      }
    >
      <form id="maintenance-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div className="col-span-full">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        <ShopSelect
          value={shopId}
          onChange={(id) => {
            setShopId(id);
            setAssetId("");
          }}
        />
        <TextField label="Issue" name="issue" required full placeholder="e.g. Broken window, leak in the store room" value={issue} onChange={(e) => setIssue(e.target.value)} />
        <TextField label="Request date" name="date" type="date" required max={todayLocal()} value={date} onChange={(e) => setDate(e.target.value)} />
        <SelectField
          label="Priority"
          name="priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as MaintenancePriority)}
          options={MAINTENANCE_PRIORITIES}
        />
        <SelectField
          label="Asset"
          name="asset"
          full
          disabled={!shopId}
          value={assetId}
          onChange={(e) => setAssetId(e.target.value)}
          options={[
            { value: "", label: shopId ? "Not a registered asset" : "Choose a shop first" },
            ...shopAssets.map((a) => ({ value: a.id, label: `${a.name} · ${a.location}` })),
          ]}
        />
        {!assetId && (
          <TextField
            label="Where is the issue?"
            name="location"
            required
            full
            placeholder="e.g. Staff toilet, first floor"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        )}
        <TextField label="Assigned technician" name="technician" placeholder="Person or company" value={technician} onChange={(e) => setTechnician(e.target.value)} />
        <TextField
          label="Cost (LKR)"
          name="cost"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          placeholder="If known"
          value={cost}
          onChange={(e) => setCost(e.target.value)}
        />
        <TextAreaField label="Notes" name="notes" rows={3} placeholder="Details of the issue, access instructions…" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </form>
    </Drawer>
  );
}
