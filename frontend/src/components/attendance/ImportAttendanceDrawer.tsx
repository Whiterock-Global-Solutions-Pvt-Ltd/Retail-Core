"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Alert, Button, FileUploadField, useApp } from "@/components";
import { formatDay, nowLocal } from "@/lib/utils/dates";
import { downloadCsv } from "@/lib/utils/csv";
import { cn } from "@/lib/utils";
import {
  ATTENDANCE_STATUSES,
  NO_WORK_STATUSES,
  spanMinutes,
  suggestStatus,
  workedMinutes,
  type AttendanceRecord,
  type AttendanceStatus,
  type Employee,
} from "@/lib/attendance";
import { Drawer } from "../ui/Drawer";

const COLUMNS = ["Date", "Share code", "Employee", "Status", "Clock-in", "Clock-out", "Break (min)", "Notes"] as const;

interface ImportAttendanceDrawerProps {
  /** Day shown on the page; the template is filled for it */
  date: string;
  today: string;
  /** Active employees in the current scope (only these can be imported) */
  employees: Employee[];
  /** Existing records, to skip duplicates */
  records: AttendanceRecord[];
  shiftFor: (employeeId: string, date: string) => { start: string; end: string } | undefined;
  onClose: () => void;
  onSave: (records: AttendanceRecord[]) => void;
}

interface Parsed {
  line: number;
  name: string;
  date: string;
  status: string;
  times: string;
  record?: AttendanceRecord;
  problem?: string;
}

/** Split CSV text into rows, handling quotes and "" inside quotes. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim()));
}

/** "2026-11-24", "24/11/2026" or "24-11-2026" → "2026-11-24" (Excel often changes the date format). */
function toIsoDate(value: string): string | null {
  const v = value.trim();
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

/** "8:00", "08:00", "08:00:00" or "5:30 PM" → "HH:MM". Empty stays empty. */
function toTime(value: string): string | null {
  const v = value.trim().toUpperCase();
  if (!v) return "";
  const m = v.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  if (m[3] === "PM" && h < 12) h += 12;
  if (m[3] === "AM" && h === 12) h = 0;
  if (h > 23 || Number(m[2]) > 59) return null;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

/**
 * Import attendance from a CSV file (made in Excel from the template, or an Export from this page).
 * Every row is checked first; only rows without problems are imported. Render only while open.
 */
export function ImportAttendanceDrawer({ date, today, employees, records, shiftFor, onClose, onSave }: ImportAttendanceDrawerProps) {
  const { user } = useApp();
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<Parsed[] | null>(null);
  const [fileError, setFileError] = useState("");

  function downloadTemplate() {
    downloadCsv(`attendance-import-${date}.csv`, [
      [...COLUMNS],
      // One line per scheduled employee, with their shift times, ready to correct
      ...employees.flatMap((e) => {
        const shift = shiftFor(e.id, date);
        return shift ? [[date, e.shareCode, e.name, "Present", shift.start, shift.end, 60, ""]] : [];
      }),
    ]);
  }

  async function readFile(file: File | undefined) {
    setParsed(null);
    setFileError("");
    if (!file) return;
    setFileName(file.name);
    if (!/\.csv$/i.test(file.name)) {
      setFileError("Choose a .csv file. In Excel use File › Save As › CSV (Comma delimited).");
      return;
    }
    const rows = parseCsv(await file.text());
    const header = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
    const col = (name: string) => header.indexOf(name.toLowerCase());
    const need = { date: col("Date"), code: col("Share code"), status: col("Status"), in: col("Clock-in"), out: col("Clock-out") };
    const missing = Object.entries(need)
      .filter(([, i]) => i < 0)
      .map(([k]) => ({ date: "Date", code: "Share code", status: "Status", in: "Clock-in", out: "Clock-out" })[k]);
    if (missing.length) {
      setFileError(`The file is missing these columns: ${missing.join(", ")}. Download the template to see the layout.`);
      return;
    }
    if (rows.length < 2) {
      setFileError("The file has no rows under the header.");
      return;
    }
    const breakCol = col("Break (min)");
    const notesCol = col("Notes");

    const seen = new Set<string>();
    const stamp = String(Date.now()).slice(-5);
    const at = nowLocal();
    const result: Parsed[] = rows.slice(1).map((r, i) => {
      const get = (c: number) => (c >= 0 ? (r[c] ?? "").trim() : "");
      const line = i + 2;
      const code = get(need.code);
      const employee = employees.find((e) => e.shareCode.toLowerCase() === code.toLowerCase());
      const day = toIsoDate(get(need.date));
      const rawStatus = get(need.status);
      const clockIn = toTime(get(need.in));
      const clockOut = toTime(get(need.out));
      const brk = get(breakCol) === "" ? 60 : Number(get(breakCol));
      const base = {
        line,
        name: employee?.name ?? (code || "—"),
        date: day ? formatDay(day) : get(need.date) || "—",
        status: rawStatus || "—",
        times: [get(need.in), get(need.out)].filter(Boolean).join(" → ") || "—",
      };
      const fail = (problem: string): Parsed => ({ ...base, problem });

      if (!employee) return fail(code ? `No active employee with share code ${code} here.` : "Share code is empty.");
      if (!day) return fail("Date not understood. Use 2026-11-24 or 24/11/2026.");
      if (day > today) return fail("Attendance can't be recorded for a future date.");
      const key = `${employee.id}|${day}`;
      if (seen.has(key)) return fail("This employee and date appear twice in the file.");
      seen.add(key);
      const existing = records.find((x) => x.employeeId === employee.id && x.date === day);
      if (existing) return fail(`Already recorded (${existing.id}). Edit that record instead.`);
      if (clockIn === null || clockOut === null) return fail("Time not understood. Use 08:30 or 5:30 PM.");
      if (!Number.isFinite(brk) || brk < 0 || brk > 240) return fail("Break must be 0–240 minutes.");

      const status = rawStatus
        ? ATTENDANCE_STATUSES.find((s) => s.toLowerCase() === rawStatus.toLowerCase())
        : suggestStatus(clockIn || undefined, workedMinutes({ clockIn: clockIn || undefined, clockOut: clockOut || undefined, breakMinutes: brk }), shiftFor(employee.id, day)?.start);
      if (!status) return fail(`Status "${rawStatus}" not known. Use ${ATTENDANCE_STATUSES.join(", ")}.`);
      const noWork = NO_WORK_STATUSES.includes(status as AttendanceStatus);
      if (!noWork && !clockIn) return fail("Clock-in time is needed (or set the status to Absent or Holiday).");
      if (!noWork && clockIn && clockOut && brk >= spanMinutes(clockIn, clockOut)) return fail("The break is longer than the time worked.");

      const notes = get(notesCol);
      return {
        ...base,
        status,
        record: {
          id: `ATT-I${stamp}${String(i + 1).padStart(3, "0")}`,
          employeeId: employee.id,
          businessId: employee.businessId,
          shopId: employee.shopId,
          date: day,
          clockIn: noWork ? undefined : clockIn || undefined,
          clockOut: noWork ? undefined : clockOut || undefined,
          breakMinutes: noWork ? 0 : brk,
          status: status as AttendanceStatus,
          approval: "Pending",
          notes: notes || undefined,
          submittedBy: user.fullName,
          history: [{ at, by: user.fullName, change: `Record created (imported from ${file.name})` }],
        },
      };
    });
    setParsed(result);
  }

  const ok = parsed?.filter((p) => p.record) ?? [];
  const bad = parsed?.filter((p) => p.problem) ?? [];

  return (
    <Drawer
      open
      wide
      onClose={onClose}
      title="Import attendance"
      description="Upload a CSV file. Every row is checked first, and only rows without problems are imported."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={ok.length === 0}
            onClick={() => {
              // TODO: POST /api/attendance/import/ (the API must check every row again)
              onSave(ok.map((p) => p.record!));
            }}
          >
            {ok.length ? `Import ${ok.length} ${ok.length === 1 ? "record" : "records"}` : "Import"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-line bg-gray-50 p-3.5 text-sm">
          <p className="m-0 font-semibold">1. Get the template</p>
          <p className="m-0 mt-1 text-muted">
            Columns: {COLUMNS.join(", ")}. It comes filled with everyone scheduled on {formatDay(date)} and their shift times. An
            Export from this page can be imported too.
          </p>
          <Button variant="secondary" size="sm" className="mt-2.5" icon={<Download className="size-4" aria-hidden="true" />} onClick={downloadTemplate}>
            Download template
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm font-semibold">2. Upload the filled file</p>
          <FileUploadField label="CSV file" accept=".csv,text/csv" hint="Save from Excel as CSV (Comma delimited)" onFiles={(f) => readFile(f[0])} />
        </div>

        {fileError && <Alert tone="danger">{fileError}</Alert>}

        {parsed && (
          <>
            <Alert tone={bad.length ? "warning" : "success"}>
              <span className="font-semibold">{fileName}:</span> {ok.length} ready to import
              {bad.length ? `, ${bad.length} with problems (these are skipped — fix them in the file and import again)` : ""}.
            </Alert>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-3 py-2 font-semibold">Row</th>
                    <th className="px-3 py-2 font-semibold">Employee / date</th>
                    <th className="px-3 py-2 font-semibold">Status / times</th>
                    <th className="px-3 py-2 font-semibold">Check</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.map((p) => (
                    <tr key={p.line} className={cn("border-t border-line align-top", p.problem && "bg-red-50/50")}>
                      <td className="px-3 py-2 text-muted">{p.line}</td>
                      <td className="px-3 py-2">
                        <p className="m-0 font-medium">{p.name}</p>
                        <p className="m-0 text-xs text-muted">{p.date}</p>
                      </td>
                      <td className="px-3 py-2">
                        <p className="m-0">{p.status}</p>
                        <p className="m-0 text-xs text-muted">{p.times}</p>
                      </td>
                      <td className={cn("px-3 py-2 text-xs", p.problem ? "font-medium text-red-700" : "text-green-700")}>
                        {p.problem ?? "✓ Ready"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
}
