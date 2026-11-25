"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  CellStack,
  Checkbox,
  ConfirmDialog,
  DataTable,
  FilterBar,
  IconButton,
  SelectField,
  TextAreaField,
  TextField,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { cn } from "@/lib/utils";
import { daysInclusive, formatDay } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
import { inScope } from "@/lib/scope";
import { COMPANY_HOLIDAY_KINDS, type CompanyHoliday, type CompanyHolidayKind } from "@/lib/attendance/company-holidays";
import { deleteCompanyHoliday, saveCompanyHoliday } from "@/lib/attendance/company-holiday-actions";
import { AttendanceTabs } from "./AttendanceTabs";

const EMPTY: Record<string, string> = { when: "upcoming", kind: "all", shop: "all" };

/** "Thu 25 Dec" or "Mon 13 Apr – Tue 14 Apr" */
const dateRange = (h: CompanyHoliday) =>
  h.startDate === h.endDate ? formatDay(h.startDate) : `${formatDay(h.startDate)} – ${formatDay(h.endDate)}`;

/**
 * Company holidays: public holidays and shop closures for all shops or some of them.
 * They show on the weekly rota, daily attendance and the dashboard calendar.
 */
export function CompanyHolidays({ initialHolidays }: { initialHolidays: CompanyHoliday[] }) {
  const router = useRouter();
  const today = useToday();
  const { businessId, shopId, shops, access } = useApp();
  const allowed = access("attendance.companyHolidays");
  const [filters, setFilters] = useState(EMPTY);
  const [editing, setEditing] = useState<CompanyHoliday | "new" | null>(null);
  const [toDelete, setToDelete] = useState<CompanyHoliday | null>(null);
  const [flash, setFlash] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const scope = { businessId, shopId };
  const scopedShops = shops.filter((s) => inScope(scope, { businessId: s.businessId, shopId: s.id }));
  const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? id;
  // A holiday is in view if it covers every shop, or any shop in the top-bar scope
  const scoped = initialHolidays.filter((h) => h.allShops || h.shopIds.some((id) => scopedShops.some((s) => s.id === id)));

  const rows = scoped
    .filter(
      (h) =>
        (filters.when === "all" || !today || (filters.when === "upcoming" ? h.endDate >= today : h.endDate < today)) &&
        (filters.kind === "all" || h.kind === filters.kind) &&
        (filters.shop === "all" || h.allShops || h.shopIds.includes(filters.shop)),
    )
    .sort((a, b) => (filters.when === "past" ? b.startDate.localeCompare(a.startDate) : a.startDate.localeCompare(b.startDate)));

  const filterDefs: FilterDef[] = [
    {
      name: "when",
      label: "Show",
      options: [
        { value: "upcoming", label: "Upcoming" },
        { value: "past", label: "Past" },
        { value: "all", label: "All" },
      ],
    },
    { name: "kind", label: "Type", options: [{ value: "all", label: "All" }, ...COMPANY_HOLIDAY_KINDS.map((k) => ({ value: k, label: k }))] },
    ...(scopedShops.length > 1
      ? [{ name: "shop", label: "Shop", options: [{ value: "all", label: "All" }, ...scopedShops.map((s) => ({ value: s.id, label: s.name }))] }]
      : []),
  ];

  const columns: Column<CompanyHoliday>[] = [
    {
      key: "name",
      header: "Holiday",
      cell: (h) => <CellStack primary={<span className="font-semibold">{h.name}</span>} secondary={h.notes ?? h.id} />,
    },
    {
      key: "dates",
      header: "Date",
      cell: (h) => {
        const days = daysInclusive(h.startDate, h.endDate);
        const soon = today && h.startDate >= today ? Math.round((Date.parse(h.startDate) - Date.parse(today)) / 86_400_000) : null;
        return (
          <CellStack
            primary={<span className="whitespace-nowrap">{dateRange(h)}</span>}
            secondary={[days > 1 ? `${days} days` : "", soon === 0 ? "today" : soon !== null && soon <= 30 ? `in ${soon} days` : ""].filter(Boolean).join(" · ") || undefined}
          />
        );
      },
    },
    { key: "kind", header: "Type", cell: (h) => <Badge tone={h.kind === "Public holiday" ? "info" : "warning"}>{h.kind}</Badge> },
    {
      key: "shops",
      header: "Shops",
      cell: (h) =>
        h.allShops ? (
          <span className="font-medium">All shops</span>
        ) : (
          <span className="text-sm" title={h.shopIds.map(shopName).join("\n")}>
            {h.shopIds.length === 1 ? shopName(h.shopIds[0]) : `${h.shopIds.length} shops`}
          </span>
        ),
    },
    { key: "paid", header: "Pay", cell: (h) => <Badge tone={h.paid ? "success" : "neutral"}>{h.paid ? "Paid" : "Unpaid"}</Badge> },
  ];

  async function confirmDelete() {
    if (!toDelete) return;
    const result = await deleteCompanyHoliday(toDelete.id);
    setFlash(result.ok ? { tone: "success", text: `${toDelete.name} deleted.` } : { tone: "danger", text: result.error });
    if (result.ok) router.refresh();
  }

  return (
    <>
      <AttendanceTabs
        actions={
          allowed.add && (
            <Button
              icon={<Plus className="size-4" aria-hidden="true" />}
              onClick={() => {
                setFlash(null);
                setEditing("new");
              }}
            >
              Add company holiday
            </Button>
          )
        }
      />

      {flash && <Alert tone={flash.tone}>{flash.text}</Alert>}

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(h) => h.id}
        minWidth={760}
        actions={(h) =>
          allowed.edit || allowed.delete ? (
            <div className="inline-flex gap-1.5">
              {allowed.edit && (
                <IconButton
                  label={`Edit ${h.name}`}
                  icon={<Pencil className="size-4" />}
                  onClick={() => {
                    setFlash(null);
                    setEditing(h);
                  }}
                />
              )}
              {allowed.delete && (
                <IconButton label={`Delete ${h.name}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(h)} />
              )}
            </div>
          ) : null
        }
        toolbar={
          <FilterBar
            filters={filterDefs}
            values={filters}
            onChange={(name, value) => setFilters((f) => ({ ...f, [name]: value }))}
            onClear={() => setFilters({ ...EMPTY, when: "all" })}
          />
        }
        footer={
          <p className="m-0 border-t border-line px-4 py-3.5 text-[13px] text-muted">
            Company holidays show on the weekly rota, daily attendance and the dashboard calendar. For one person&apos;s time off,
            use Staff leave.
          </p>
        }
        emptyMessage={
          scoped.length
            ? filters.when === "upcoming"
              ? "No upcoming company holidays."
              : "No company holidays match these filters."
            : "No company holidays yet."
        }
      />

      {editing && (
        <CompanyHolidayDrawer
          holiday={editing === "new" ? undefined : editing}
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
        title="Delete company holiday?"
        message={`“${toDelete?.name ?? ""}” will be removed from the rota, attendance and calendar.`}
        confirmLabel="Delete holiday"
        danger
      />
    </>
  );
}

/** Add or edit a company holiday. Mount it only while open, so the form starts fresh. */
function CompanyHolidayDrawer({
  holiday,
  onClose,
  onSaved,
}: {
  holiday?: CompanyHoliday;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { businessId, shopId, shops } = useApp();
  const scopedShops = shops.filter((s) => inScope({ businessId, shopId }, { businessId: s.businessId, shopId: s.id }));
  // When editing, keep the holiday's own shops pickable even if they're outside the current scope
  const pickable = [...scopedShops, ...shops.filter((s) => holiday?.shopIds.includes(s.id) && !scopedShops.includes(s))];

  const [name, setName] = useState(holiday?.name ?? "");
  const [kind, setKind] = useState<CompanyHolidayKind>(holiday?.kind ?? "Public holiday");
  const [startDate, setStartDate] = useState(holiday?.startDate ?? "");
  const [endDate, setEndDate] = useState(holiday?.endDate ?? "");
  const [allShops, setAllShops] = useState(holiday?.allShops ?? scopedShops.length === shops.length);
  const [shopIds, setShopIds] = useState<string[]>(holiday?.shopIds ?? (shopId !== "all" ? [shopId] : []));
  const [paid, setPaid] = useState(holiday?.paid ?? true);
  const [notes, setNotes] = useState(holiday?.notes ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const result = await saveCompanyHoliday({
      id: holiday?.id,
      name,
      kind,
      startDate,
      endDate: endDate || startDate,
      allShops,
      shopIds,
      paid,
      notes,
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved(holiday ? `${name.trim()} updated.` : `${name.trim()} added.`);
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={holiday ? `Edit ${holiday.name}` : "Add company holiday"}
      description="A public holiday or a shop closure. Staff in the chosen shops aren't rostered on these days."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="company-holiday-form" disabled={saving}>
            {saving ? "Saving…" : holiday ? "Save changes" : "Add holiday"}
          </Button>
        </>
      }
    >
      <form id="company-holiday-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div className="col-span-full">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        <TextField label="Holiday name" name="name" required full placeholder="e.g. Christmas Day, Annual stock-take" value={name} onChange={(e) => setName(e.target.value)} />
        <SelectField
          label="Type"
          name="kind"
          full
          value={kind}
          onChange={(e) => setKind(e.target.value as CompanyHolidayKind)}
          options={COMPANY_HOLIDAY_KINDS}
        />
        <TextField
          label="First day"
          name="startDate"
          type="date"
          required
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            if (!endDate || endDate < e.target.value) setEndDate(e.target.value);
          }}
        />
        <TextField label="Last day" name="endDate" type="date" required min={startDate || undefined} value={endDate} onChange={(e) => setEndDate(e.target.value)} hint="Same as the first day for a one-day holiday" />

        <fieldset className="col-span-full m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 text-[13px] font-medium text-ink-2">
            Shops <span className="text-red-600">*</span>
          </legend>
          <Checkbox label={<span className="font-medium">All shops</span>} checked={allShops} onChange={(e) => setAllShops(e.target.checked)} />
          {!allShops && (
            <div className="flex flex-wrap gap-2">
              {pickable.map((s) => {
                const on = shopIds.includes(s.id);
                return (
                  <label
                    key={s.id}
                    className={cn(
                      "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px]",
                      on ? "border-brand bg-brand-soft font-medium text-ink" : "border-line-strong bg-surface text-ink-2",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="accent-brand"
                      checked={on}
                      onChange={() => setShopIds((ids) => (on ? ids.filter((x) => x !== s.id) : [...ids, s.id]))}
                    />
                    {s.name}
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>

        <div className="col-span-full">
          <Checkbox label="Paid holiday (staff are paid for these days)" checked={paid} onChange={(e) => setPaid(e.target.checked)} />
        </div>
        <TextAreaField label="Notes" name="notes" rows={2} placeholder="Anything staff should know" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </form>
    </Drawer>
  );
}
