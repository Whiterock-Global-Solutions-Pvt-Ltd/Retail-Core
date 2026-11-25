"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Trash2 } from "lucide-react";
import {
  Alert,
  Button,
  CellStack,
  ConfirmDialog,
  DataTable,
  FilterBar,
  IconButton,
  Modal,
  Pagination,
  StatCard,
  StatGrid,
  StatusBadge,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { formatDate } from "@/lib/utils";
import { useToday } from "@/lib/utils/use-today";
import { inScope } from "@/lib/attendance";
import { EMPLOYMENT_TYPES, wageLabel, type StaffMember } from "@/lib/staff";
import { StaffAvatar } from "./StaffAvatar";

const PAGE_SIZE = 10;
const EMPTY_FILTERS: Record<string, string> = { shop: "all", position: "all", type: "all", status: "Active" };

interface StaffTableProps {
  initialRows: StaffMember[];
  attendanceCount: Record<string, number>;
}

export function StaffTable({ initialRows, attendanceCount }: StaffTableProps) {
  const router = useRouter();
  const today = useToday();
  const { businessId, shopId, shops, access } = useApp();
  const allowed = access("staff.list");

  const [rows, setRows] = useState(initialRows);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [toRemove, setToRemove] = useState<StaffMember | null>(null);
  const [flash, setFlash] = useState("");

  const scoped = rows.filter((r) => inScope(r, businessId, shopId));
  const positions = [...new Set(rows.map((r) => r.role))].sort();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scoped.filter(
      (r) =>
        (filters.shop === "all" || r.shopId === filters.shop) &&
        (filters.position === "all" || r.role === filters.position) &&
        (filters.type === "all" || r.employmentType === filters.type) &&
        (filters.status === "all" || r.status === filters.status) &&
        (!q || [r.id, r.name, r.shareCode, r.phone, r.nic, r.role].some((v) => v.toLowerCase().includes(q))),
    );
  }, [scoped, search, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const active = scoped.filter((r) => r.status === "Active");
  const newThisMonth = today ? active.filter((r) => r.joiningDate.startsWith(today.slice(0, 7))).length : "–";
  const temporary = active.filter((r) => r.employmentType === "Temporary").length;

  // Only shops that have staff in the current scope
  const staffShops = shops.filter((s) => scoped.some((r) => r.shopId === s.id));

  const filterDefs: FilterDef[] = [
    { name: "shop", label: "Business / Shop", options: [{ value: "all", label: "All shops" }, ...staffShops.map((s) => ({ value: s.id, label: s.name }))] },
    { name: "position", label: "Job position", options: [{ value: "all", label: "All" }, ...positions.map((p) => ({ value: p, label: p }))] },
    { name: "type", label: "Employment type", options: [{ value: "all", label: "All" }, ...EMPLOYMENT_TYPES.map((t) => ({ value: t, label: t }))] },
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

    // Related details share one cell (name + ID + share code, position + type, phone + joining date, wage + period) so the table fits the screen.
  const columns: Column<StaffMember>[] = [
    {
      key: "name",
      header: "Employee",
      cell: (r) => (
        <div className="flex items-center gap-2.5">
          <StaffAvatar name={r.name} photoUrl={r.photoUrl} size="sm" />
          <CellStack
            primary={
              <Link href={`/staff/${r.id}`} className="text-ink no-underline hover:underline">
                {r.name}
              </Link>
            }
            secondary={
              <span className="whitespace-nowrap">
                <span className="font-semibold text-brand">{r.id}</span> · {r.shareCode}
              </span>
            }
          />
        </div>
      ),
    },
    { key: "role", header: "Position", cell: (r) => <CellStack primary={r.role} secondary={r.employmentType} /> },
    {
      key: "shop",
      header: "Business / Shop",
      cell: (r) => (
        <CellStack
          primary={shops.find((s) => s.id === r.shopId)?.name ?? ""}
        />
      ),
    },
    {
      key: "phone",
      header: "Contact",
      cell: (r) => (
        <CellStack
          primary={
            <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="whitespace-nowrap hover:underline">
              {r.phone}
            </a>
          }
          secondary={<span className="whitespace-nowrap">Joined {formatDate(r.joiningDate)}</span>}
        />
      ),
    },
    {
      key: "wage",
      header: "Wage rate",
      align: "right",
      cell: (r) => {
        // "LKR 145,600.00 / month" → amount on top, "per month" under it
        const [amount, per] = wageLabel(r.wageAmount, r.payFrequency).split(" / ");
        return (
          <CellStack
            primary={<span className="whitespace-nowrap">{amount}</span>}
            secondary={per ? `per ${per}` : undefined}
          />
        );
      },
    },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];
  const hasAttendance = toRemove ? (attendanceCount[toRemove.id] ?? 0) > 0 : false;

  function markInactive(member: StaffMember) {
    // TODO: PATCH /api/staff/{id}/ { status: "Inactive", leaving_date } (also adds an employment history entry)
    setRows((prev) => prev.map((r) => (r.id === member.id ? { ...r, status: "Inactive" as const, leavingDate: r.leavingDate ?? (today || undefined) } : r)));
    setToRemove(null);
    setFlash(`${member.name} marked as inactive. Their attendance and wage history is kept.`);
  }

  function remove(member: StaffMember) {
    // TODO: DELETE /api/staff/{id}/
    setRows((prev) => prev.filter((r) => r.id !== member.id));
    setFlash(`${member.name} deleted.`);
  }

  return (
    <>
      {flash && <Alert tone="success">{flash}</Alert>}

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(r) => r.id}
        minWidth={860}
        toolbar={
          <FilterBar
            searchPlaceholder="Search by ID, name, share code, phone or NIC"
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
              setFilters({ position: "all", type: "all", status: "all" });
              setSearch("");
              setPage(1);
            }}
          />
        }
        actions={(r) => (
          <div className="inline-flex gap-1.5">
            <IconButton label={`View ${r.name}`} icon={<Eye className="size-4" />} onClick={() => router.push(`/staff/${r.id}`)} />
            {allowed.edit && (
              <IconButton label={`Edit ${r.name}`} icon={<Pencil className="size-4" />} onClick={() => router.push(`/staff/${r.id}/edit`)} />
            )}
            {allowed.delete && (
              <IconButton
                label={`Delete ${r.name}`}
                tone="danger"
                icon={<Trash2 className="size-4" />}
                onClick={() => {
                  setFlash("");
                  setToRemove(r);
                }}
              />
            )}
          </div>
        )}
        footer={<Pagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} noun="employees" onPageChange={setPage} />}
        emptyMessage={
          filters.status === "Active" && filtered.length === 0 && scoped.length > 0
            ? "No active employees match. Try Status: All."
            : "No employees match your search or filters."
        }
      />

      {/* Employees with attendance can't be deleted (it would break payroll history) */}
      {toRemove && hasAttendance && (
        <Modal
          open
          onClose={() => setToRemove(null)}
          title={`Can't delete ${toRemove.name}`}
          description={`${toRemove.name} has ${attendanceCount[toRemove.id]} attendance records used for wages and reports.`}
          footer={
            <>
              <Button variant="secondary" onClick={() => setToRemove(null)}>
                Cancel
              </Button>
              {toRemove.status === "Active" && <Button onClick={() => markInactive(toRemove)}>Mark as inactive</Button>}
            </>
          }
        >
          <p className="text-sm text-ink-2">
            {toRemove.status === "Active"
              ? "Mark them as inactive instead. They will disappear from rotas and attendance, but their history stays for reports and audits."
              : "This employee is already inactive, so nothing else needs to be done."}
          </p>
        </Modal>
      )}
      <ConfirmDialog
        open={toRemove !== null && !hasAttendance}
        onClose={() => setToRemove(null)}
        onConfirm={() => toRemove && remove(toRemove)}
        title="Delete employee?"
        message={`${toRemove?.name ?? ""} (${toRemove?.id ?? ""}) has no attendance records and will be deleted permanently.`}
        confirmLabel="Delete employee"
        danger
      />
    </>
  );
}