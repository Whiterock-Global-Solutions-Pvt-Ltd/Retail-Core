"use client";

import { useState, type FormEvent } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import {
  Alert,
  Button,
  CalculatedField,
  CellStack,
  ConfirmDialog,
  DataTable,
  FilterBar,
  IconButton,
  Modal,
  SelectField,
  StatCard,
  StatGrid,
  StatusBadge,
  TextAreaField,
  TextField,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { daysInclusive, formatDay } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
import { HOLIDAY_TYPES, inScope, type Employee, type HolidayRecord, type HolidayType } from "@/lib/attendance";
import { AttendanceTabs } from "./AttendanceTabs";

const EMPTY_FILTERS: Record<string, string> = { shop: "all", type: "all", status: "all" };

export function HolidayManager({ employees, initialHolidays }: { employees: Employee[]; initialHolidays: HolidayRecord[] }) {
  const today = useToday();
  const { businessId, shopId, shops, can } = useApp();
  const canApprove = can("attendance.holidays.approve");
  const canAdd = can("attendance.holidays.add");
  const canDelete = can("attendance.holidays.delete");

  const [holidays, setHolidays] = useState(initialHolidays);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [adding, setAdding] = useState(false);
  const [toDelete, setToDelete] = useState<HolidayRecord | null>(null);
  const [flash, setFlash] = useState("");

  const team = employees.filter((e) => e.status === "Active" && inScope(e, businessId, shopId));
  const nameOf = (id: string) => employees.find((e) => e.id === id);
  const scoped = holidays.filter((h) => inScope(h, businessId, shopId));
  const q = search.trim().toLowerCase();
  const filtered = scoped
    .filter(
      (h) =>
        (filters.shop === "all" || h.shopId === filters.shop) &&
        (filters.type === "all" || h.type === filters.type) &&
        (filters.status === "all" || h.status === filters.status) &&
        (!q || `${h.id} ${nameOf(h.employeeId)?.name} ${h.reason}`.toLowerCase().includes(q)),
    )
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  const pending = scoped.filter((h) => h.status === "Pending");
  const onLeaveToday = today ? scoped.filter((h) => h.status === "Approved" && today >= h.startDate && today <= h.endDate).length : "–";
  const upcoming = today ? scoped.filter((h) => h.status === "Approved" && h.startDate > today).length : "–";
  const approvedDays = scoped.filter((h) => h.status === "Approved").reduce((s, h) => s + daysInclusive(h.startDate, h.endDate), 0);

  function setStatus(h: HolidayRecord, status: "Approved" | "Rejected") {
    // TODO: PATCH /api/holidays/{id}/ { status }
    setHolidays((prev) => prev.map((x) => (x.id === h.id ? { ...x, status } : x)));
    setFlash(`${h.id} ${status.toLowerCase()} for ${nameOf(h.employeeId)?.name}.`);
  }

  const filterDefs: FilterDef[] = [
    {
      name: "shop",
      label: "Business / Shop",
      options: [{ value: "all", label: "All shops" }, ...shops.filter((s) => scoped.some((h) => h.shopId === s.id)).map((s) => ({ value: s.id, label: s.name }))],
    },
    { name: "type", label: "Holiday type", options: [{ value: "all", label: "All" }, ...HOLIDAY_TYPES.map((t) => ({ value: t, label: t }))] },
    { name: "status", label: "Status", options: ["all", "Pending", "Approved", "Rejected"].map((v) => ({ value: v, label: v === "all" ? "All" : v })) },
  ];

  const columns: Column<HolidayRecord>[] = [
    { key: "id", header: "Holiday ID", className: "whitespace-nowrap font-semibold" },
    {
      key: "employee",
      header: "Employee",
      cell: (h) => <CellStack primary={nameOf(h.employeeId)?.name ?? h.employeeId} secondary={nameOf(h.employeeId)?.shareCode} />,
    },
    {
      key: "shop",
      header: "Business / Shop",
      cell: (h) => <>{shops.find((s) => s.id === h.shopId)?.name ?? ""}</>,
    },
    { key: "type", header: "Holiday type", cell: (h) => <span className="whitespace-nowrap">{h.type}</span> },
    { key: "start", header: "Start date", cell: (h) => <span className="whitespace-nowrap">{formatDay(h.startDate)}</span> },
    { key: "end", header: "End date", cell: (h) => <span className="whitespace-nowrap">{formatDay(h.endDate)}</span> },
    { key: "days", header: "Days", align: "right", cell: (h) => <span className="font-semibold">{daysInclusive(h.startDate, h.endDate)}</span> },
    { key: "reason", header: "Reason", cell: (h) => <CellStack primary={h.reason} secondary={h.notes} /> },
    { key: "status", header: "Status", cell: (h) => <StatusBadge status={h.status} /> },
  ];

  return (
    <>
      <AttendanceTabs
        actions={
          canAdd && (
            <Button
              icon={<Plus className="size-4" aria-hidden="true" />}
              onClick={() => {
                setFlash("");
                setAdding(true);
              }}
            >
              Add holiday
            </Button>
          )
        }
      />

      {flash && <Alert tone="success">{flash}</Alert>}
      {!canApprove && pending.length > 0 && <Alert>Only managers with attendance approval rights can approve or reject requests.</Alert>}

      <DataTable
        columns={columns}
        rows={filtered}
        getRowId={(h) => h.id}
        minWidth={1150}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by holiday ID, employee or reason"
            search={search}
            onSearchChange={setSearch}
            filters={filterDefs}
            values={filters}
            onChange={(name, value) => setFilters((f) => ({ ...f, [name]: value }))}
            onClear={() => {
              setFilters(EMPTY_FILTERS);
              setSearch("");
            }}
          />
        }
        actions={(h) =>
          h.status === "Pending" ? (
            <div className="inline-flex gap-1.5">
              {canApprove && (
                <>
                  <IconButton label={`Approve ${h.id}`} icon={<Check className="size-4" />} onClick={() => setStatus(h, "Approved")} />
                  <IconButton label={`Reject ${h.id}`} tone="danger" icon={<X className="size-4" />} onClick={() => setStatus(h, "Rejected")} />
                </>
              )}
              {canDelete && (
                <IconButton label={`Delete ${h.id}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(h)} />
              )}
            </div>
          ) : null
        }
        emptyMessage="No holidays match these filters."
      />

      {adding && (
        <HolidayModal
          team={team}
          holidays={holidays}
          today={today}
          onClose={() => setAdding(false)}
          onSave={(h) => {
            // TODO: POST /api/holidays/
            setHolidays((prev) => [h, ...prev]);
            setAdding(false);
            setFlash(`${h.id} added for ${nameOf(h.employeeId)?.name}. It waits for approval.`);
          }}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          // TODO: DELETE /api/holidays/{id}/
          if (toDelete) setHolidays((prev) => prev.filter((h) => h.id !== toDelete.id));
        }}
        title="Delete holiday request?"
        message={`${toDelete?.id ?? ""} will be removed.`}
        confirmLabel="Delete"
        danger
      />
    </>
  );
}

interface HolidayModalProps {
  team: Employee[];
  holidays: HolidayRecord[];
  today: string;
  onClose: () => void;
  onSave: (h: HolidayRecord) => void;
}

function HolidayModal({ team, holidays, today, onClose, onSave }: HolidayModalProps) {
  const { shops } = useApp();
  const [employeeId, setEmployeeId] = useState("");
  const [type, setType] = useState<HolidayType>("Annual leave");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const employee = team.find((e) => e.id === employeeId);
  const days = start && end && end >= start ? daysInclusive(start, end) : 0;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const found: Record<string, string> = {};
    if (!employee) found.employee = "Select the employee.";
    if (!start) found.start = "Enter the start date.";
    if (!end) found.end = "Enter the end date.";
    else if (start && end < start) found.end = "End date can't be before the start date.";
    if (!data.reason?.trim()) found.reason = "Enter a short reason.";
    const overlap = holidays.find((h) => h.employeeId === employeeId && h.status !== "Rejected" && start <= h.endDate && end >= h.startDate);
    if (overlap) found.start = `Overlaps ${overlap.id} (${formatDay(overlap.startDate)} – ${formatDay(overlap.endDate)}).`;

    setErrors(found);
    if (Object.keys(found).length > 0 || !employee) return;

    onSave({
      id: `HOL-N${String(Date.now()).slice(-4)}`,
      employeeId: employee.id,
      businessId: employee.businessId,
      shopId: employee.shopId,
      type,
      startDate: start,
      endDate: end,
      reason: data.reason.trim(),
      notes: data.notes?.trim() || undefined,
      status: "Pending",
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Add holiday"
      description="Leave requests wait for a manager to approve them."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="holiday-form">
            Save holiday
          </Button>
        </>
      }
    >
      <form id="holiday-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Employee"
          name="employee"
          required
          full
          placeholder="Select employee"
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          options={team.map((e) => ({ value: e.id, label: `${e.name} · ${e.shareCode}` }))}
          hint={
            employee
              ? shops.find((s) => s.id === employee.shopId)?.name
              : undefined
          }
          error={errors.employee}
        />
        <SelectField label="Holiday type" name="type" value={type} onChange={(e) => setType(e.target.value as HolidayType)} options={HOLIDAY_TYPES} />
        <CalculatedField label="Number of days" value={days ? `${days} day${days > 1 ? "s" : ""}` : "—"} hint="Start and end date both count" />
        <TextField label="Start date" name="start" type="date" required value={start} onChange={(e) => setStart(e.target.value)} error={errors.start} />
        <TextField label="End date" name="end" type="date" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} error={errors.end} />
        <TextField label="Reason" name="reason" required full placeholder="e.g. Family wedding" error={errors.reason} />
        <TextAreaField label="Notes" name="notes" full placeholder="Optional, e.g. medical certificate received" />
      </form>
    </Modal>
  );
}