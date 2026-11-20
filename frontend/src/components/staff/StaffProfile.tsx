"use client";

import { useState } from "react";
import { ArrowRight, Download, Eye, EyeOff, FileText } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  DataTable,
  EmptyState,
  FileUploadField,
  KeyValueList,
  StatCard,
  StatGrid,
  StatusBadge,
  TwoColumn,
  useApp,
  type Column,
  type Tone,
} from "@/components";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { daysInclusive, formatDay, monthLabel } from "@/lib/utils/dates";
import { useToday } from "@/lib/utils/use-today";
import {
  buildOvertime,
  buildWageRow,
  formatDuration,
  overtimeMinutes,
  spanMinutes,
  workedMinutes,
  type AttendanceRecord,
  type HolidayRecord,
  type OvertimeRow,
  type RotaShift,
  type SalaryAdvance,
  type ShiftStatus,
  type WageApprovalStatus,
  type WageRow,
} from "@/lib/attendance";
import {
  ageOn,
  assignmentStatus,
  hourlyRateFrom,
  maskId,
  wageLabel,
  workDaysLabel,
  type BranchAssignment,
  type EmploymentEvent,
  type StaffDocument,
  type StaffMember,
} from "@/lib/staff";
import { StaffAvatar } from "@/components/staff/StaffAvatar";

type TabId = "personal" | "employment" | "branches" | "attendance" | "rota" | "holidays" | "overtime" | "wages" | "documents";

const SHIFT_TONE: Record<ShiftStatus, Tone> = { Scheduled: "info", Completed: "success", Missed: "danger", Cancelled: "neutral" };
const WAGE_TONE: Record<WageApprovalStatus, Tone> = { Draft: "neutral", Pending: "warning", Approved: "success" };

interface StaffProfileProps {
  member: StaffMember;
  attendance: AttendanceRecord[];
  rota: RotaShift[];
  holidays: HolidayRecord[];
  wageInputs: { approvals: Record<string, WageApprovalStatus>; advances: SalaryAdvance[] };
  assignments: BranchAssignment[];
  history: EmploymentEvent[];
  documents: StaffDocument[];
}

export function StaffProfile(props: StaffProfileProps) {
  const { member, attendance, rota, holidays, wageInputs, assignments, history } = props;
  const { businesses, shops, user } = useApp();
  const today = useToday();
  const [tab, setTab] = useState<TabId>("personal");
  const [showId, setShowId] = useState(false);
  const [documents, setDocuments] = useState(props.documents);
  const [flash, setFlash] = useState("");

  const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? id;
  const businessName = (id: string) => businesses.find((b) => b.id === id)?.name ?? id;

  // Latest month that has attendance, for the summary cards
  const periods = [...new Set(attendance.map((a) => a.date.slice(0, 7)))].sort().reverse();
  const latest = periods[0];
  const latestRecords = attendance.filter((a) => latest && a.date.startsWith(latest));
  const daysWorked = latestRecords.filter((a) => ["Present", "Late", "Half-day"].includes(a.status)).length;
  const otLatest = latestRecords.reduce((s, a) => s + overtimeMinutes(workedMinutes(a)), 0);
  const leaveDays = holidays.filter((h) => h.status === "Approved").reduce((s, h) => s + daysInclusive(h.startDate, h.endDate), 0);

  const recentAttendance = [...attendance].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 31);
  const shifts = [...rota].sort((a, b) => b.date.localeCompare(a.date));
  const overtime = buildOvertime(attendance, [member]);
  const wages = periods.map((p) => buildWageRow(member, p, attendance, wageInputs.approvals, wageInputs.advances));

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "personal", label: "Personal information" },
    { id: "employment", label: "Employment" },
    { id: "branches", label: "Business / Shop", count: assignments.length },
    { id: "attendance", label: "Attendance", count: attendance.length },
    { id: "rota", label: "Weekly rota", count: rota.length },
    { id: "holidays", label: "Holidays", count: holidays.length },
    { id: "overtime", label: "Overtime", count: overtime.length },
    { id: "wages", label: "Wage reports", count: wages.length },
    { id: "documents", label: "Documents", count: documents.length },
  ];

  function addDocuments(files: File[]) {
    // TODO: POST /api/staff/{id}/documents/ (multipart/form-data)
    const added: StaffDocument[] = files.map((f, i) => ({
      id: `SD-N${i}-${f.size}`,
      employeeId: member.id,
      name: f.name,
      type: "Other",
      sizeKb: Math.max(1, Math.round(f.size / 1024)),
      uploadedAt: today,
      uploadedBy: user.fullName,
    }));
    setDocuments((prev) => [...added, ...prev]);
    if (added.length) setFlash(`${added.length} document${added.length > 1 ? "s" : ""} added.`);
  }

  return (
    <>
      {/* Summary strip */}
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <StaffAvatar name={member.name} photoUrl={member.photoUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold">{member.name}</p>
            <p className="text-sm text-muted">
              {member.role} · {member.employmentType} · {shopName(member.shopId)}, {businessName(member.businessId)}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <span>{member.id}</span>·<span>Share code {member.shareCode}</span>·<StatusBadge status={member.status} />
            </p>
          </div>
        </div>
      </Card>

      <StatGrid>
        <StatCard
          label="Wage rate"
          value={formatCurrency(member.wageAmount)}
          hint={`per ${{ Monthly: "month", Weekly: "week", Daily: "day", Hourly: "hour" }[member.payFrequency]} · ${formatCurrency(hourlyRateFrom(member.wageAmount, member.payFrequency))} / hour`}
        />
        <StatCard label={`Days worked${latest ? ` · ${monthLabel(latest)}` : ""}`} value={latest ? daysWorked : "—"} tone="success" />
        <StatCard label={`Overtime${latest ? ` · ${monthLabel(latest)}` : ""}`} value={formatDuration(otLatest)} />
        <StatCard label="Approved leave" value={`${leaveDays} day${leaveDays === 1 ? "" : "s"}`} />
      </StatGrid>

      {flash && <Alert tone="success">{flash}</Alert>}

      <div role="tablist" aria-label="Employee profile" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3.5 text-sm",
              tab === t.id ? "border-brand font-semibold text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {t.label}
            {t.count !== undefined && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-ink-2">{t.count}</span>}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="flex flex-col gap-5">
        {tab === "personal" && (
          <TwoColumn
            main={
              <>
                <KeyValueList
                  title="Personal information"
                  items={[
                    { label: "Full name", value: member.name },
                    {
                      label: "NIC / Passport no.",
                      value: (
                        <span className="inline-flex items-center gap-2">
                          <span className="tabular-nums">{showId ? member.nic : maskId(member.nic)}</span>
                          <button type="button" onClick={() => setShowId((v) => !v)} className="text-muted hover:text-ink" aria-label={showId ? "Hide ID number" : "Show ID number"}>
                            {showId ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </button>
                        </span>
                      ),
                    },
                    {
                      label: "Date of birth",
                      value: `${formatDate(member.dateOfBirth)}${today ? ` (${ageOn(member.dateOfBirth, today)} years)` : ""}`,
                    },
                    {
                      label: "Phone number",
                      value: (
                        <a href={`tel:${member.phone.replace(/\s/g, "")}`} className="text-brand hover:underline">
                          {member.phone}
                        </a>
                      ),
                    },
                    {
                      label: "Email address",
                      value: member.email ? (
                        <a href={`mailto:${member.email}`} className="text-brand hover:underline">
                          {member.email}
                        </a>
                      ) : (
                        "—"
                      ),
                    },
                    { label: "Residential address", value: member.address },
                  ]}
                />
                {member.notes && (
                  <Card>
                    <CardHeader title="Notes" />
                    <p className="whitespace-pre-line text-sm">{member.notes}</p>
                  </Card>
                )}
              </>
            }
            aside={
              <KeyValueList
                title="Emergency contact"
                items={[
                  { label: "Name", value: member.emergencyName },
                  { label: "Relationship", value: member.emergencyRelation ?? "—" },
                  {
                    label: "Phone",
                    value: (
                      <a href={`tel:${member.emergencyPhone.replace(/\s/g, "")}`} className="text-brand hover:underline">
                        {member.emergencyPhone}
                      </a>
                    ),
                  },
                ]}
              />
            }
          />
        )}

        {tab === "employment" && (
          <TwoColumn
            main={
              <KeyValueList
                title="Employment information"
                items={[
                  { label: "Employee ID", value: member.id },
                  { label: "Employee share code", value: member.shareCode },
                  { label: "Job position", value: member.role },
                  { label: "Employment type", value: member.employmentType },
                  { label: "Joining date", value: formatDate(member.joiningDate) },
                  { label: "Leaving date", value: member.leavingDate ? formatDate(member.leavingDate) : "—" },
                  { label: "Payment frequency", value: member.payFrequency },
                  { label: "Basic salary / wage rate", value: wageLabel(member.wageAmount, member.payFrequency) },
                  { label: "Hourly rate (calculated)", value: `${formatCurrency(hourlyRateFrom(member.wageAmount, member.payFrequency))} / hour` },
                  { label: "Usual shift", value: `${member.shiftStart}–${member.shiftEnd}, ${workDaysLabel(member.workDays)}` },
                  { label: "Status", value: <StatusBadge status={member.status} /> },
                  { label: "Created", value: `${formatDate(member.createdAt)} by ${member.createdBy}` },
                ]}
              />
            }
            aside={
              <Card>
                <CardHeader title="Employment history" />
                {history.length ? (
                  <ol className="flex flex-col gap-4 border-l border-line pl-4">
                    {history.map((h) => (
                      <li key={h.id} className="relative text-sm">
                        <span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-brand" aria-hidden="true" />
                        <p className="font-semibold">{h.type}</p>
                        <p className="text-ink-2">{h.details}</p>
                        {(h.from || h.to) && (
                          <p className="text-xs text-muted">
                            {h.from ?? "—"} → {h.to ?? "—"}
                          </p>
                        )}
                        <p className="text-xs text-muted">
                          {formatDate(h.date)} · {h.recordedBy}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted">No history yet.</p>
                )}
              </Card>
            }
          />
        )}

        {tab === "branches" && (
          <DataTable
            columns={[
              { key: "shop", header: "Business / Shop", cell: (a) => <span className="whitespace-nowrap">{`${businessName(a.businessId)} · ${shopName(a.shopId)}`}</span> },
              { key: "role", header: "Role at branch" },
              { key: "type", header: "Type", cell: (a) => <Badge tone={a.isPrimary ? "info" : "neutral"}>{a.isPrimary ? "Home branch" : "Extra"}</Badge> },
              { key: "start", header: "From", cell: (a) => formatDate(a.startDate) },
              { key: "end", header: "To", cell: (a) => (a.endDate ? formatDate(a.endDate) : "Ongoing") },
              {
                key: "status",
                header: "Status",
                cell: (a) => {
                  if (!today) return null;
                  const s = assignmentStatus(a, today);
                  return <Badge tone={s === "Active" ? "success" : s === "Upcoming" ? "info" : "neutral"}>{s}</Badge>;
                },
              },
            ] satisfies Column<BranchAssignment>[]}
            rows={[...assignments].sort((a, b) => b.startDate.localeCompare(a.startDate))}
            getRowId={(a) => a.id}
            minWidth={800}
            footer={
              <div className="flex justify-end border-t border-line px-4 py-3">
                <Button href="/staff/branches" variant="ghost" size="sm">
                  Manage branch assignments <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            }
          />
        )}

        {tab === "attendance" && (
          <DataTable
            columns={[
              { key: "date", header: "Date", cell: (r) => <span className="whitespace-nowrap font-medium">{formatDay(r.date)}</span> },
              { key: "in", header: "Clock-in", cell: (r) => r.clockIn ?? "—" },
              { key: "out", header: "Clock-out", cell: (r) => r.clockOut ?? "—" },
              { key: "worked", header: "Worked", align: "right", cell: (r) => (r.clockOut ? formatDuration(workedMinutes(r)) : "—") },
              { key: "ot", header: "Overtime", align: "right", cell: (r) => formatDuration(overtimeMinutes(workedMinutes(r))) },
              { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
              { key: "approval", header: "Approval", cell: (r) => <StatusBadge status={r.approval} /> },
            ] satisfies Column<AttendanceRecord>[]}
            rows={recentAttendance}
            getRowId={(r) => r.id}
            minWidth={760}
            emptyMessage="No attendance recorded yet."
            footer={
              <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] text-muted">
                <span>Last {recentAttendance.length} records</span>
                <Button href="/attendance/history" variant="ghost" size="sm">
                  Full attendance history <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            }
          />
        )}

        {tab === "rota" && (
          <DataTable
            columns={[
              { key: "date", header: "Shift date", cell: (s) => <span className="whitespace-nowrap font-medium">{formatDay(s.date)}</span> },
              { key: "time", header: "Shift", cell: (s) => `${s.start}–${s.end}` },
              { key: "break", header: "Break", align: "right", cell: (s) => `${s.breakMinutes} min` },
              { key: "hours", header: "Scheduled hours", align: "right", cell: (s) => formatDuration(Math.max(0, spanMinutes(s.start, s.end) - s.breakMinutes)) },
              { key: "status", header: "Shift status", cell: (s) => <Badge tone={SHIFT_TONE[s.status]}>{s.status}</Badge> },
              { key: "by", header: "Assigned by", cell: (s) => s.assignedBy },
            ] satisfies Column<RotaShift>[]}
            rows={shifts}
            getRowId={(s) => s.id}
            minWidth={760}
            emptyMessage="No shifts in the rota."
            footer={
              <div className="flex justify-end border-t border-line px-4 py-3">
                <Button href="/attendance/rota" variant="ghost" size="sm">
                  Open weekly rota <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            }
          />
        )}

        {tab === "holidays" && (
          <DataTable
            columns={[
              { key: "id", header: "Holiday ID", className: "font-semibold" },
              { key: "type", header: "Holiday type" },
              { key: "start", header: "Start", cell: (h) => formatDay(h.startDate) },
              { key: "end", header: "End", cell: (h) => formatDay(h.endDate) },
              { key: "days", header: "Days", align: "right", cell: (h) => daysInclusive(h.startDate, h.endDate) },
              { key: "reason", header: "Reason" },
              { key: "status", header: "Status", cell: (h) => <StatusBadge status={h.status} /> },
            ] satisfies Column<HolidayRecord>[]}
            rows={[...holidays].sort((a, b) => b.startDate.localeCompare(a.startDate))}
            getRowId={(h) => h.id}
            minWidth={760}
            emptyMessage="No holidays recorded."
          />
        )}

        {tab === "overtime" && (
          <DataTable
            columns={[
              { key: "id", header: "Overtime ID", className: "font-semibold" },
              { key: "date", header: "Date", cell: (r) => <span className="whitespace-nowrap">{formatDay(r.date)}</span> },
              { key: "normal", header: "Normal hours", align: "right", cell: (r) => formatDuration(r.normalMinutes) },
              { key: "ot", header: "Overtime hours", align: "right", cell: (r) => <span className="font-semibold">{formatDuration(r.overtimeMinutes)}</span> },
              { key: "rate", header: "Rate", align: "right", cell: (r) => `${formatCurrency(r.rate)}/h` },
              { key: "amount", header: "Amount", align: "right", cell: (r) => <span className="font-semibold">{formatCurrency(r.amount)}</span> },
              { key: "approval", header: "Approval", cell: (r) => <StatusBadge status={r.approval} /> },
            ] satisfies Column<OvertimeRow>[]}
            rows={overtime}
            getRowId={(r) => r.id}
            minWidth={800}
            emptyMessage="No overtime yet."
            footer={
              <p className="border-t border-line px-4 py-3 text-right text-[13px] text-muted">
                Total {formatDuration(overtime.reduce((s, r) => s + r.overtimeMinutes, 0))} ·{" "}
                <strong className="text-ink">{formatCurrency(overtime.reduce((s, r) => s + r.amount, 0))}</strong>
              </p>
            }
          />
        )}

        {tab === "wages" && (
          <DataTable
            columns={[
              { key: "period", header: "Payment period", cell: (w) => <span className="font-medium">{monthLabel(w.period)}</span> },
              { key: "days", header: "Days", align: "right", cell: (w) => w.daysWorked },
              { key: "normal", header: "Normal hours", align: "right", cell: (w) => formatDuration(w.normalMinutes) },
              { key: "ot", header: "Overtime hours", align: "right", cell: (w) => formatDuration(w.overtimeMinutes) },
              { key: "basic", header: "Basic wage", align: "right", cell: (w) => formatCurrency(w.basicWage) },
              { key: "otAmount", header: "Overtime", align: "right", cell: (w) => formatCurrency(w.overtimeAmount) },
              { key: "deductions", header: "Deductions", align: "right", cell: (w) => formatCurrency(w.deductions) },
              { key: "total", header: "Total payable", align: "right", cell: (w) => <span className="font-bold">{formatCurrency(w.totalPayable)}</span> },
              { key: "approval", header: "Approval", cell: (w) => <Badge tone={WAGE_TONE[w.approval]}>{w.approval}</Badge> },
            ] satisfies Column<WageRow>[]}
            rows={wages}
            getRowId={(w) => w.period}
            minWidth={1000}
            emptyMessage="No wage reports yet."
            footer={
              <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] text-muted">
                <span>Only approved hours are paid.</span>
                <Button href="/attendance/wages" variant="ghost" size="sm">
                  Branch wage reports <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            }
          />
        )}

        {tab === "documents" && (
          <Card>
            <CardHeader title="Documents" description="NIC copy, CV, appointment letter, certificates." />
            {documents.length ? (
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                {documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 px-3.5 py-3 text-sm">
                    <FileText className="size-5 shrink-0 text-muted" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{d.name}</p>
                      <p className="text-xs text-muted">
                        {d.sizeKb < 1024 ? `${d.sizeKb} KB` : `${(d.sizeKb / 1024).toFixed(1)} MB`} · {d.uploadedAt ? formatDate(d.uploadedAt) : "today"} · {d.uploadedBy}
                      </p>
                    </div>
                    <Badge tone="neutral">{d.type}</Badge>
                    {/* TODO: link to the file URL from the API */}
                    <Button variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden="true" />} disabled>
                      Download
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No documents yet" message="Upload a copy of the NIC and the appointment letter." />
            )}
            <FileUploadField label="Upload documents" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" multiple onFiles={addDocuments} />
          </Card>
        )}
      </div>
    </>
  );
}