"use client";

import { useState, type FormEvent } from "react";
import { CalendarX, Plus } from "lucide-react";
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
  SelectField,
  StatCard,
  StatGrid,
  TextAreaField,
  TextField,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { formatDate } from "@/lib/utils";
import { addDays } from "@/lib/dates";
import { useToday } from "@/lib/use-today";
import { inScope } from "@/lib/attendance";
import { assignmentStatus, type BranchAssignment, type StaffMember } from "@/lib/staff";
import { StaffAvatar } from "../StaffAvatar";

const STATUS_TONE = { Active: "success", Upcoming: "info", Ended: "neutral" } as const;

interface BranchAssignmentsProps {
  staff: StaffMember[];
  initialAssignments: BranchAssignment[];
}

export function BranchAssignments({ staff, initialAssignments }: BranchAssignmentsProps) {
  const today = useToday();
  const { businessId, shopId, businesses, shops, user } = useApp();

  const [assignments, setAssignments] = useState(initialAssignments);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({ status: "Active", type: "all" });
  const [adding, setAdding] = useState(false);
  const [toEnd, setToEnd] = useState<BranchAssignment | null>(null);
  const [flash, setFlash] = useState("");

  const byId = new Map(staff.map((s) => [s.id, s]));
  const statusOf = (a: BranchAssignment) => (today ? assignmentStatus(a, today) : "Active");
  const scoped = assignments.filter((a) => inScope(a, businessId, shopId));
  const q = search.trim().toLowerCase();
  const rows = scoped
    .filter(
      (a) =>
        (filters.status === "all" || statusOf(a) === filters.status) &&
        (filters.type === "all" || (filters.type === "home" ? a.isPrimary : !a.isPrimary)) &&
        (!q || `${byId.get(a.employeeId)?.name} ${byId.get(a.employeeId)?.shareCode} ${a.role}`.toLowerCase().includes(q)),
    )
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  const active = scoped.filter((a) => statusOf(a) === "Active");
  const extra = active.filter((a) => !a.isPrimary);
  const endingSoon = today ? active.filter((a) => a.endDate && a.endDate <= addDays(today, 30)).length : "–";

  const columns: Column<BranchAssignment>[] = [
    {
      key: "employee",
      header: "Employee",
      cell: (a) => {
        const s = byId.get(a.employeeId);
        return (
          <div className="flex items-center gap-2.5">
            <StaffAvatar name={s?.name ?? a.employeeId} photoUrl={s?.photoUrl} size="sm" />
            <CellStack primary={s?.name ?? a.employeeId} secondary={s?.shareCode} />
          </div>
        );
      },
    },
    {
      key: "shop",
      header: "Business / Shop",
      cell: (a) => <CellStack primary={shops.find((s) => s.id === a.shopId)?.name ?? ""} secondary={businesses.find((b) => b.id === a.businessId)?.name} />,
    },
    { key: "role", header: "Role at branch" },
    { key: "type", header: "Type", cell: (a) => <Badge tone={a.isPrimary ? "info" : "neutral"}>{a.isPrimary ? "Home branch" : "Extra"}</Badge> },
    { key: "start", header: "From", cell: (a) => <span className="whitespace-nowrap">{formatDate(a.startDate)}</span> },
    { key: "end", header: "To", cell: (a) => <span className="whitespace-nowrap">{a.endDate ? formatDate(a.endDate) : "Ongoing"}</span> },
    { key: "status", header: "Status", cell: (a) => (today ? <Badge tone={STATUS_TONE[statusOf(a)]}>{statusOf(a)}</Badge> : null) },
    { key: "by", header: "Assigned by", cell: (a) => <CellStack primary={a.assignedBy} secondary={a.notes} /> },
  ];

  function endAssignment(a: BranchAssignment) {
    // TODO: PATCH /api/staff/branch-assignments/{id}/ { end_date }
    const end = today && today >= a.startDate ? today : a.startDate;
    setAssignments((prev) => prev.map((x) => (x.id === a.id ? { ...x, endDate: end } : x)));
    setFlash(`${byId.get(a.employeeId)?.name} no longer assigned to ${shops.find((s) => s.id === a.shopId)?.name} after ${formatDate(end)}.`);
  }

  return (
    <>
      <div className="flex justify-end">
        <Button
          icon={<Plus className="size-4" aria-hidden="true" />}
          onClick={() => {
            setFlash("");
            setAdding(true);
          }}
        >
          Assign to a branch
        </Button>
      </div>

      <StatGrid>
        <StatCard label="Active assignments" value={active.length} />
        <StatCard label="Covering extra branches" value={extra.length} hint="Staff working outside their home branch" />
        <StatCard label="Ending in 30 days" value={endingSoon} tone={typeof endingSoon === "number" && endingSoon > 0 ? "warning" : "default"} />
        <StatCard label="Branches staffed" value={new Set(active.map((a) => a.shopId)).size} />
      </StatGrid>

      {flash && <Alert tone="success">{flash}</Alert>}
      <Alert>
        The <strong>home branch</strong> is set on the employee&apos;s profile (Edit employee). Use this page for <strong>extra</strong> branches, such as
        weekend cover or shared staff. Staff only see a shop once they are assigned to it.
      </Alert>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(a) => a.id}
        minWidth={1150}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by employee, share code or role"
            search={search}
            onSearchChange={setSearch}
            filters={[
              {
                name: "status",
                label: "Status",
                options: [
                  { value: "all", label: "All" },
                  { value: "Active", label: "Active" },
                  { value: "Upcoming", label: "Upcoming" },
                  { value: "Ended", label: "Ended" },
                ],
              },
              {
                name: "type",
                label: "Type",
                options: [
                  { value: "all", label: "All" },
                  { value: "home", label: "Home branch" },
                  { value: "extra", label: "Extra" },
                ],
              },
            ] satisfies FilterDef[]}
            values={filters}
            onChange={(name, value) => setFilters((f) => ({ ...f, [name]: value }))}
            onClear={() => {
              setFilters({ status: "all", type: "all" });
              setSearch("");
            }}
          />
        }
        actions={(a) =>
          !a.isPrimary && statusOf(a) !== "Ended" ? (
            <IconButton label={`End assignment for ${byId.get(a.employeeId)?.name}`} icon={<CalendarX className="size-4" />} onClick={() => setToEnd(a)} />
          ) : null
        }
        emptyMessage="No assignments match these filters."
      />

      {adding && (
        <AssignModal
          staff={staff.filter((s) => s.status === "Active")}
          assignments={assignments}
          today={today}
          userName={user.fullName}
          onClose={() => setAdding(false)}
          onSave={(a) => {
            // TODO: POST /api/staff/branch-assignments/
            setAssignments((prev) => [a, ...prev]);
            setAdding(false);
            setFlash(`${byId.get(a.employeeId)?.name} assigned to ${shops.find((s) => s.id === a.shopId)?.name}.`);
          }}
        />
      )}

      <ConfirmDialog
        open={toEnd !== null}
        onClose={() => setToEnd(null)}
        onConfirm={() => toEnd && endAssignment(toEnd)}
        title="End this assignment?"
        message={`${byId.get(toEnd?.employeeId ?? "")?.name ?? ""} will no longer work at ${shops.find((s) => s.id === toEnd?.shopId)?.name ?? ""} from today. Their home branch doesn't change.`}
        confirmLabel="End assignment"
      />
    </>
  );
}

interface AssignModalProps {
  staff: StaffMember[];
  assignments: BranchAssignment[];
  today: string;
  userName: string;
  onClose: () => void;
  onSave: (a: BranchAssignment) => void;
}

function AssignModal({ staff, assignments, today, userName, onClose, onSave }: AssignModalProps) {
  const { businesses, shops } = useApp();
  const [employeeId, setEmployeeId] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [shopId, setShopId] = useState("");
  const [role, setRole] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const employee = staff.find((s) => s.id === employeeId);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const notes = String(new FormData(e.currentTarget).get("notes") ?? "").trim();
    const found: Record<string, string> = {};
    if (!employee) found.employee = "Select the employee.";
    if (!shopId) found.shop = "Select the shop.";
    else if (employee && employee.shopId === shopId) found.shop = "This is already the employee's home branch.";
    if (!role.trim()) found.role = "Enter their role at this branch.";
    if (!start) found.start = "Enter the start date.";
    if (end && start && end < start) found.end = "End date can't be before the start date.";
    // No two assignments to the same shop at the same time
    const clash = assignments.find(
      (a) => a.employeeId === employeeId && a.shopId === shopId && start <= (a.endDate ?? "9999-12-31") && (end || "9999-12-31") >= a.startDate,
    );
    if (clash && !found.shop) found.shop = `Already assigned here (${clash.id}) for these dates.`;

    setErrors(found);
    if (Object.keys(found).length > 0 || !employee) return;

    onSave({
      id: `BA-N${assignments.length + 1}`,
      employeeId: employee.id,
      businessId,
      shopId,
      role: role.trim(),
      startDate: start,
      endDate: end || undefined,
      isPrimary: false,
      assignedBy: userName,
      notes: notes || undefined,
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Assign to a branch"
      description="Adds an extra branch. The employee's home branch stays the same."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="assign-form">
            Save assignment
          </Button>
        </>
      }
    >
      <form id="assign-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Employee"
          name="employee"
          required
          full
          placeholder="Select employee"
          value={employeeId}
          onChange={(e) => {
            setEmployeeId(e.target.value);
            const s = staff.find((x) => x.id === e.target.value);
            if (s && !role) setRole(s.role);
          }}
          options={staff.map((s) => ({ value: s.id, label: `${s.name} · ${s.shareCode}` }))}
          hint={employee ? `Home branch: ${shops.find((s) => s.id === employee.shopId)?.name}` : undefined}
          error={errors.employee}
        />
        <SelectField
          label="Business"
          name="business"
          required
          placeholder="Select business"
          value={businessId}
          onChange={(e) => {
            setBusinessId(e.target.value);
            setShopId("");
          }}
          options={businesses.map((b) => ({ value: b.id, label: b.name }))}
        />
        <SelectField
          label="Shop"
          name="shop"
          required
          disabled={!businessId}
          placeholder={businessId ? "Select shop" : "Select a business first"}
          value={shopId}
          onChange={(e) => setShopId(e.target.value)}
          options={shops.filter((s) => s.businessId === businessId).map((s) => ({ value: s.id, label: s.name }))}
          error={errors.shop}
        />
        <TextField label="Role at this branch" name="role" required full placeholder="e.g. Relief cashier (weekends)" value={role} onChange={(e) => setRole(e.target.value)} error={errors.role} />
        <TextField label="Start date" name="start" type="date" required value={start} onChange={(e) => setStart(e.target.value)} error={errors.start} />
        <TextField label="End date" name="end" type="date" min={start} value={end} onChange={(e) => setEnd(e.target.value)} hint="Leave empty if ongoing" error={errors.end} />
        <TextAreaField label="Notes" name="notes" full placeholder="Optional, e.g. covering while someone is on leave" />
      </form>
    </Modal>
  );
}