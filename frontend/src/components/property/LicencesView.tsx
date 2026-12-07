"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Download, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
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
import { addDays } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
import { deleteLicence, saveLicence } from "@/lib/property/actions";
import {
  LICENCE_STATUSES,
  LICENCE_TONE,
  LICENCE_TYPES,
  daysUntil,
  licenceStatus,
  type LicenceSavedStatus,
  type PropertyAttachment,
  type PropertyLicence,
} from "@/lib/property";
import { AttachmentCount, AttachmentsField, PropertyTabs, ShopSelect, Suggestions, usePropertyScope } from "./PropertyParts";

import { useApp } from "@/components/providers/AppProvider";
const PAGE_SIZE = 10;
const EMPTY: Record<string, string> = { shop: "all", type: "all", status: "all" };
const withAll = (values: { value: string; label: string }[]) => [{ value: "all", label: "All" }, ...values];

/** "in 12 days", "today", "5 days ago" */
function relative(days: number): string {
  if (days === 0) return "today";
  const n = Math.abs(days);
  const unit = n === 1 ? "day" : "days";
  return days > 0 ? `in ${n} ${unit}` : `${n} ${unit} ago`;
}

/** Licences & permits for each shop, with expiry tracking. */
export function LicencesView({ licences }: { licences: PropertyLicence[] }) {
  const router = useRouter();
  const today = useToday();
  const allowed = useApp().access("property.licences");
  const { inView, scopedShops, shopName, businessName, manyShops } = usePropertyScope();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ licence?: PropertyLicence; renew?: boolean } | null>(null);
  const [toDelete, setToDelete] = useState<PropertyLicence | null>(null);
  const [flash, setFlash] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const status = (l: PropertyLicence) => licenceStatus(l, today);
  const scoped = licences.filter(inView);
  const types = [...new Set(scoped.map((l) => l.type))].sort();
  const q = search.trim().toLowerCase();
  const filtered = scoped.filter(
    (l) =>
      (filters.shop === "all" || l.shopId === filters.shop) &&
      (filters.type === "all" || l.type === filters.type) &&
      (filters.status === "all" || status(l) === filters.status) &&
      (!q || `${l.id} ${l.type} ${l.licenceNumber ?? ""} ${l.authority} ${shopName(l.shopId)}`.toLowerCase().includes(q)),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const filterDefs: FilterDef[] = [
    ...(manyShops
      ? [{ name: "shop", label: "Shop", options: withAll(scopedShops.map((s) => ({ value: s.id, label: s.name }))) }]
      : []),
    { name: "type", label: "Licence type", options: withAll(types.map((t) => ({ value: t, label: t }))) },
    { name: "status", label: "Status", options: withAll(LICENCE_STATUSES.map((s) => ({ value: s, label: s }))) },
  ];

  const columns: Column<PropertyLicence>[] = [
    {
      key: "type",
      header: "Licence",
      cell: (l) => <CellStack primary={<span className="font-semibold">{l.type}</span>} secondary={[l.id, l.licenceNumber].filter(Boolean).join(" · ")} />,
    },
    {
      key: "shop",
      header: "Shop / business",
      cell: (l) => <CellStack primary={shopName(l.shopId)} secondary={businessName(l.businessId)} />,
    },
    { key: "authority", header: "Issuing authority", hideBelow: "xl" },
    { key: "issueDate", header: "Issued", hideBelow: "2xl", cell: (l) => <span className="whitespace-nowrap">{formatDate(l.issueDate)}</span> },
    {
      key: "expiryDate",
      header: "Expires",
      cell: (l) => (
        <CellStack
          primary={<span className="whitespace-nowrap">{formatDate(l.expiryDate)}</span>}
          secondary={today ? relative(daysUntil(l.expiryDate, today)) : undefined}
        />
      ),
    },
    { key: "documents", header: "Document", hideBelow: "lg", cell: (l) => <AttachmentCount files={l.documents} /> },
    { key: "status", header: "Status", cell: (l) => <Badge tone={LICENCE_TONE[status(l)]}>{status(l)}</Badge> },
  ];

  async function confirmDelete() {
    if (!toDelete) return;
    const result = await deleteLicence(toDelete.id);
    setFlash(result.ok ? { tone: "success", text: `${toDelete.type} (${toDelete.id}) deleted.` } : { tone: "danger", text: result.error });
    if (result.ok) router.refresh();
  }

  function exportCsv() {
    downloadCsv("licences.csv", [
      ["Licence ID", "Type", "Licence number", "Shop", "Business", "Issuing authority", "Issue date", "Expiry date", "Status", "Documents"],
      ...filtered.map((l) => [
        l.id,
        l.type,
        l.licenceNumber ?? "",
        shopName(l.shopId),
        businessName(l.businessId),
        l.authority,
        l.issueDate,
        l.expiryDate,
        status(l),
        l.documents.map((d) => d.name).join("; "),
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
                setEditing({});
              }}
            >
              Add licence
            </Button>
          )
        }
      />

      {flash && <Alert tone={flash.tone}>{flash.text}</Alert>}

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(l) => l.id}
        minWidth={900}
        actions={(l) => {
          const s = status(l);
          return (
            <div className="inline-flex gap-1.5">
              {allowed.edit && (s === "Expired" || s === "Expiring soon") && (
                <IconButton
                  label={`Renew ${l.type}`}
                  icon={<RefreshCw className="size-4" />}
                  onClick={() => {
                    setFlash(null);
                    setEditing({ licence: l, renew: true });
                  }}
                />
              )}
              {allowed.edit && (
              <IconButton
                label={`Edit ${l.type}`}
                icon={<Pencil className="size-4" />}
                onClick={() => {
                  setFlash(null);
                  setEditing({ licence: l });
                }}
              />
              )}
              {allowed.delete && (
                <IconButton label={`Delete ${l.type}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(l)} />
              )}
            </div>
          );
        }}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by licence, number, authority or shop"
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
        footer={<Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} noun="licences" onPageChange={setPage} />}
        emptyMessage={scoped.length ? "No licences match these filters." : "No licences registered yet."}
      />

      {editing && (
        <LicenceDrawer
          licence={editing.licence}
          renew={editing.renew}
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
        title="Delete licence?"
        message={`“${toDelete?.type ?? ""}” for ${toDelete ? shopName(toDelete.shopId) : ""} and its documents will be removed. To keep the history, renew it instead.`}
        confirmLabel="Delete licence"
        danger
      />
    </>
  );
}

/**
 * Add, edit or renew a licence. Renewing keeps the licence and moves it to the next period:
 * it starts the day after the old expiry and runs for the same length of time.
 */
function LicenceDrawer({
  licence,
  renew,
  onClose,
  onSaved,
}: {
  licence?: PropertyLicence;
  renew?: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { defaultShopId } = usePropertyScope();
  const period = licence ? Math.max(1, daysUntil(licence.expiryDate, licence.issueDate)) : 0;
  const [shopId, setShopId] = useState(licence?.shopId ?? defaultShopId);
  const [type, setType] = useState(licence?.type ?? "");
  const [licenceNumber, setLicenceNumber] = useState(licence?.licenceNumber ?? "");
  const [authority, setAuthority] = useState(licence?.authority ?? "");
  const [issueDate, setIssueDate] = useState(licence ? (renew ? addDays(licence.expiryDate, 1) : licence.issueDate) : "");
  const [expiryDate, setExpiryDate] = useState(licence ? (renew ? addDays(licence.expiryDate, period + 1) : licence.expiryDate) : "");
  const [status, setStatus] = useState<LicenceSavedStatus>(licence?.status ?? "Active");
  const [notes, setNotes] = useState(licence?.notes ?? "");
  const [documents, setDocuments] = useState<PropertyAttachment[]>(licence?.documents ?? []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const result = await saveLicence({
      id: licence?.id,
      shopId,
      type,
      licenceNumber,
      authority,
      issueDate,
      expiryDate,
      status,
      notes,
      documents,
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved(
      renew
        ? `${result.id} renewed until ${formatDate(expiryDate)}.`
        : licence
          ? `${result.id} updated.`
          : `${result.id}: ${type.trim()} registered.`,
    );
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={renew ? `Renew ${licence?.type}` : licence ? `Edit ${licence.id}` : "Add licence"}
      description={
        renew
          ? "The dates are set to the next period. Check them against the new licence and attach its copy."
          : "Trade licences, permits and certificates the shop must hold. You'll see a warning before each one expires."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="licence-form" disabled={saving}>
            {saving ? "Saving…" : renew ? "Save renewal" : licence ? "Save changes" : "Register licence"}
          </Button>
        </>
      }
    >
      <form id="licence-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div className="col-span-full">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        <ShopSelect value={shopId} onChange={setShopId} disabled={renew} />
        <TextField label="Licence type" name="type" required list="licence-types" placeholder="e.g. Trade licence" value={type} onChange={(e) => setType(e.target.value)} />
        <Suggestions id="licence-types" options={LICENCE_TYPES} />
        <TextField label="Licence number" name="number" placeholder="As printed on the licence" value={licenceNumber} onChange={(e) => setLicenceNumber(e.target.value)} />
        <TextField label="Issuing authority" name="authority" required full placeholder="e.g. Municipal Council, Fire Brigade" value={authority} onChange={(e) => setAuthority(e.target.value)} />
        <TextField label="Issue date" name="issueDate" type="date" required value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        <TextField
          label="Expiry date"
          name="expiryDate"
          type="date"
          required
          min={issueDate || undefined}
          value={expiryDate}
          onChange={(e) => setExpiryDate(e.target.value)}
        />
        <SelectField
          label="Status"
          name="status"
          full
          value={status}
          onChange={(e) => setStatus(e.target.value as LicenceSavedStatus)}
          options={[
            { value: "Active", label: "Active (issued)" },
            { value: "Pending", label: "Pending (applied for / renewal in progress)" },
          ]}
          hint="“Expiring soon” and “Expired” are shown automatically from the expiry date."
        />
        <TextAreaField label="Notes" name="notes" rows={2} placeholder="Inspection dates, conditions, reminders…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <AttachmentsField
            label="Licence copy"
            value={documents}
            onChange={setDocuments}
            saved={licence?.documents.map((d) => d.name)}
          />
      </form>
    </Drawer>
  );
}
