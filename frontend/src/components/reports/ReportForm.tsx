"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { formatDateTime, formatMoney, nextId, todayLocal } from "@/lib/stock";
import {
  EXTRA_FIELDS,
  EXTRA_GROUPS,
  MAX_ATTACHMENT_BYTES,
  NOTE_FIELDS,
  checkReport,
  emptyExtras,
  emptyNotes,
  formatSignedLKR,
  reportFigures,
} from "@/lib/reports";
import { createReport, updateReport } from "@/lib/reports/actions";
import type { Business, CurrentUser, Shop } from "@/types";
import type { ExtraNumberKey } from "@/lib/reports";
import type { DailyReport, ReportExtras, ReportInput, ReportNotes } from "@/types/index";
import { ReportStatusBadge } from "./ReportBits";

interface FormState {
  date: string;
  shopId: string;
  openingCash: string;
  cashSales: string;
  cardSales: string;
  otherSales: string;
  expenses: string;
  closingCash: string;
  openingTime: string;
  closingTime: string;
  /** The daily sheet's extra figures, as typed (blank = 0) */
  extras: Record<ExtraNumberKey, string>;
  notes: ReportNotes;
}

/** Saved figures → form text; zeros show as blank so the form isn't full of 0s. */
const extrasToForm = (e: ReportExtras): Record<ExtraNumberKey, string> =>
  Object.fromEntries(EXTRA_FIELDS.map((f) => [f.key, e[f.key] ? String(e[f.key]) : ""])) as Record<ExtraNumberKey, string>;

const inputCls =
  "h-9 w-full min-w-0 rounded-md border border-gray-300 bg-white px-2.5 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const numberCls = `${inputCls} text-right tabular-nums`;
const readOnlyCls = "h-9 w-full min-w-0 rounded-md border border-line bg-gray-50 px-2.5 text-sm text-muted";
const sectionCls = "rounded-xl border border-line bg-white px-4 py-3.5";

const optionalNumber = (v: string) => (v.trim() === "" ? null : Number(v));

export function ReportForm({
  shops,
  reports,
  currentUser,
  report,
  initialShopId,
  initialDate,
}: {
  businesses: Business[];
  shops: Shop[];
  /** All reports, for the one-per-shop-per-day check and the next ID */
  reports: DailyReport[];
  currentUser: CurrentUser;
  /** Pass a report to edit it; leave out to submit a new one. */
  report?: DailyReport;
  /** Pre-fill from a link such as /sales/daily-reports/new?shop=SHP-NUG-004&date=2026-11-16 */
  initialShopId?: string;
  initialDate?: string;
}) {
  const router = useRouter();
  const shopLabel = (shopId: string) => {
    return shops.find((s) => s.id === shopId)?.name ?? shopId;
  };
  const [today] = useState(todayLocal);
  const canDraft = !report || report.status === "Draft";

  const [form, setForm] = useState<FormState>(() =>
    report
      ? {
          date: report.date,
          shopId: report.shopId,
          openingCash: String(report.openingCash),
          cashSales: String(report.cashSales),
          cardSales: String(report.cardSales),
          otherSales: String(report.otherSales),
          expenses: String(report.expenses),
          closingCash: String(report.closingCash),
          openingTime: report.extras?.openingTime ?? "",
          closingTime: report.extras?.closingTime ?? "",
          extras: extrasToForm(report.extras ?? emptyExtras()),
          notes: { ...report.notes },
        }
      : {
          date: initialDate && initialDate <= today ? initialDate : today,
          shopId: shops.some((s) => s.id === initialShopId) ? initialShopId! : (shops[0]?.id ?? ""),
          openingCash: "",
          cashSales: "",
          cardSales: "",
          otherSales: "",
          expenses: "",
          closingCash: "",
          openingTime: "",
          closingTime: "",
          extras: extrasToForm(emptyExtras()),
          notes: emptyNotes(),
        },
  );
  const [documents, setDocuments] = useState<File[]>([]);
  const [saving, setSaving] = useState<false | "draft" | "submit">(false);
  const [error, setError] = useState<string | null>(null);

  // Any change clears the last save error, so it never shows after it's been fixed.
  const set =
    (key: Exclude<keyof FormState, "notes" | "extras">) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setError(null);
      setForm((f) => ({ ...f, [key]: e.target.value }));
    };
  const setExtra = (key: ExtraNumberKey) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setForm((f) => ({ ...f, extras: { ...f.extras, [key]: e.target.value } }));
  };
  const setNote = (key: keyof ReportNotes) => (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setError(null);
    setForm((f) => ({ ...f, notes: { ...f.notes, [key]: e.target.value } }));
  };

  const opening = optionalNumber(form.openingCash);
  const cashSales = optionalNumber(form.cashSales);
  const cardSales = optionalNumber(form.cardSales);
  const otherSales = optionalNumber(form.otherSales);
  const salesEntered = cashSales !== null && cardSales !== null && otherSales !== null;
  const expenses = optionalNumber(form.expenses);
  const closing = optionalNumber(form.closingCash);
  const figures = reportFigures({
    openingCash: opening ?? 0,
    cashSales: cashSales ?? 0,
    cardSales: cardSales ?? 0,
    otherSales: otherSales ?? 0,
    expenses: expenses ?? 0,
    closingCash: closing ?? 0,
  });
  const allEntered = salesEntered && opening !== null && expenses !== null && closing !== null;

  const toInput = (submit: boolean): ReportInput => ({
    date: form.date,
    shopId: form.shopId,
    openingCash: opening,
    cashSales,
    cardSales,
    otherSales,
    expenses,
    closingCash: closing,
    extras: {
      ...(Object.fromEntries(
        EXTRA_FIELDS.map((f) => [f.key, form.extras[f.key].trim() === "" ? 0 : Number(form.extras[f.key])]),
      ) as Record<ExtraNumberKey, number>),
      openingTime: form.openingTime,
      closingTime: form.closingTime,
    },
    notes: form.notes,
    documents,
    submit,
  });

  const checks = useMemo(
    () => checkReport(toInput(true), { reports, editing: report, today }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form, reports, report, today],
  );

  const handleDocuments = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const tooBig = files.find((f) => f.size > MAX_ATTACHMENT_BYTES);
    if (tooBig) {
      setError(`${tooBig.name} is larger than 10 MB.`);
      e.target.value = "";
      return;
    }
    setError(null);
    setDocuments((d) => [...d, ...files]);
    e.target.value = "";
  };

  const save = async (submit: boolean) => {
    const payload = toInput(submit);
    const problem = checkReport(payload, { reports, editing: report, today }).find((c) => c.type === "err");
    if (problem) {
      setError(`${problem.text}.`);
      return;
    }
    setError(null);
    setSaving(submit ? "submit" : "draft");
    try {
      const result = report ? await updateReport(report.id, payload) : await createReport(payload);
      if (!result.ok) {
        setSaving(false);
        setError(result.error);
        return;
      }
      router.push(`/sales/daily-reports/${result.id}`);
      router.refresh();
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error ? err.message : "Couldn't save the report. Try again.");
    }
  };

  const submitLabel = report && report.status !== "Draft" ? "Resubmit report" : "Submit report";

  return (
    <div className="flex flex-wrap items-start gap-4">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save(true);
        }}
        className="flex min-w-0 flex-[999_1_520px] flex-col gap-3"
      >
        {report?.status === "Rejected" && report.review && (
          <div role="note" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p className="m-0 font-semibold">
              Rejected by {report.review.by} on {formatDateTime(report.review.at)}
            </p>
            <p className="m-0 mt-1">{report.review.comment}</p>
          </div>
        )}

        <FormSection title="Report details" columns={4}>
          <Field label="Report ID">
            <input
              readOnly
              value={report ? report.id : `${nextId("DR", reports.map((r) => r.id), 4)} (auto)`}
              className={readOnlyCls}
            />
          </Field>
          <Field label="Report date *">
            <input type="date" max={today} value={form.date} onChange={set("date")} className={inputCls} />
          </Field>
          <Field label="Business / Shop *">
            <select value={form.shopId} onChange={set("shopId")} className={inputCls}>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {shopLabel(s.id)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Prepared by">
            <input readOnly value={report?.preparedBy ?? currentUser.fullName} className={readOnlyCls} />
          </Field>
        </FormSection>

        <FormSection title="Sales & cash" columns={6}>
          <Field label="Opening cash *" title="Cash in the till at opening">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.openingCash} onChange={set("openingCash")} className={numberCls} />
          </Field>
          <Field label="Cash sales *" title="All cash taken today">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.cashSales} onChange={set("cashSales")} className={numberCls} />
          </Field>
          <Field label="Card sales *" title="From the card machine settlement">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.cardSales} onChange={set("cardSales")} className={numberCls} />
          </Field>
          <Field label="Other sales *" title="QR, bank transfer, vouchers… (0 if none)">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.otherSales} onChange={set("otherSales")} className={numberCls} />
          </Field>
          <Field label="Cash expenses *" title="Paid from the till today (0 if none)">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.expenses} onChange={set("expenses")} className={numberCls} />
          </Field>
          <Field label="Closing cash *" title="Counted in the till at closing">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.closingCash} onChange={set("closingCash")} className={numberCls} />
          </Field>
          <div className="col-span-full grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Output label="Total sales" value={salesEntered ? `LKR ${formatMoney(figures.totalSales)}` : "—"} />
            <Output
              label="Expected cash"
              hint="Opening + cash − expenses"
              value={cashSales !== null && opening !== null && expenses !== null ? `LKR ${formatMoney(figures.expectedCash)}` : "—"}
            />
            <Output
              label={
                allEntered && figures.difference !== 0
                  ? figures.difference < 0
                    ? "Difference · short"
                    : "Difference · extra"
                  : "Difference"
              }
              value={allEntered ? `LKR ${formatSignedLKR(figures.difference)}` : "—"}
              tone={!allEntered || figures.difference === 0 ? "neutral" : figures.difference < 0 ? "short" : "over"}
            />
          </div>
        </FormSection>

        <section className={sectionCls}>
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[15px] font-semibold">Daily sheet</h2>
            <span className="text-xs text-muted">Optional · blank = 0</span>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            <SheetGroup title="Trading hours" count={2}>
              <Field label="Opening">
                <input type="time" value={form.openingTime} onChange={set("openingTime")} className={inputCls} />
              </Field>
              <Field label="Closing">
                <input type="time" value={form.closingTime} onChange={set("closingTime")} className={inputCls} />
              </Field>
            </SheetGroup>
            {EXTRA_GROUPS.map((g) => (
              <SheetGroup key={g.title} title={g.title} count={g.fields.length}>
                {g.fields.map((f) => (
                  <Field key={f.key} label={f.label}>
                    <input
                      type="number"
                      min={0}
                      step={f.kind === "count" ? 1 : "0.01"}
                      inputMode={f.kind === "count" ? "numeric" : "decimal"}
                      placeholder="0"
                      value={form.extras[f.key]}
                      onChange={setExtra(f.key)}
                      className={numberCls}
                    />
                  </Field>
                ))}
              </SheetGroup>
            ))}
          </div>
        </section>

        <FormSection title="Notes & documents" columns={3}>
          {NOTE_FIELDS.map((n) => (
            <Field
              key={n.key}
              label={n.key === "general" && allEntered && figures.difference !== 0 ? `${n.label} *` : n.label}
            >
              <textarea
                rows={2}
                value={form.notes[n.key]}
                onChange={setNote(n.key)}
                placeholder={n.placeholder}
                className="w-full resize-y rounded-md border border-gray-300 px-2.5 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </Field>
          ))}
          <div className="flex min-w-0 flex-col gap-1 text-xs font-medium text-gray-700">
            Attachments
            <span className="relative flex h-[60px] cursor-pointer items-center justify-center gap-2 rounded-md border-[1.5px] border-dashed border-gray-300 bg-gray-50 px-3 text-center hover:bg-gray-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
              </svg>
              <span className="text-[13px] font-semibold text-brand">Upload</span>
              <span className="text-[11px] font-normal text-muted">Cash count, Z-report · 10 MB</span>
              <input type="file" multiple onChange={handleDocuments} aria-label="Attachments" className="absolute inset-0 cursor-pointer opacity-0" />
            </span>
          </div>
          {(documents.length > 0 || (report?.documentNames.length ?? 0) > 0) && (
            <ul className="col-span-full m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[13px]">
              {report?.documentNames.map((n) => (
                <li key={n} className="text-muted">
                  📎 {n} <span className="text-xs">(saved)</span>
                </li>
              ))}
              {documents.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-2">
                  📎 {f.name}
                  <button
                    type="button"
                    onClick={() => setDocuments((d) => d.filter((_, j) => j !== i))}
                    className="border-0 bg-transparent text-xs font-medium text-red-700"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </FormSection>

        {error && (
          <p role="alert" className="m-0 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </p>
        )}

        <FormActions
          cancelHref={report ? `/sales/daily-reports/${report.id}` : "/sales/daily-reports"}
          submitLabel={submitLabel}
          draftLabel={canDraft ? "Save as draft" : undefined}
          onDraft={() => {
            if (!saving) save(false);
          }}
          submitting={saving !== false}
        />
      </form>

      <aside aria-label="Workflow and review" className="flex flex-[1_1_300px] flex-col gap-4">
        <Card>
          <h2 className="m-0 mb-3 text-[15px] font-semibold">Workflow</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {checks.map((c) => (
              <li
                key={c.text}
                className={cn(
                  "flex items-start gap-2.5 text-[13px]",
                  c.type === "err" && "text-red-700",
                  c.type === "warn" && "text-amber-800",
                )}
              >
                <CheckIcon type={c.type} />
                <span>{c.text}</span>
              </li>
            ))}
            <li className="flex items-start gap-2.5 text-[13px] text-muted">
              <CheckIcon type="todo" />
              <span>Submit, then a manager reviews</span>
            </li>
          </ul>
        </Card>

        <Card>
          <h2 className="m-0 mb-1 text-[15px] font-semibold">Manager review</h2>
          <p className="m-0 mb-3 text-[13px] text-muted">Completed by the reviewing manager after you submit.</p>
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Row label="Reviewed by" value={report?.review?.by ?? "—"} />
            <Row label="Review date" value={report?.review ? formatDateTime(report.review.at) : "—"} />
          </dl>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-muted">Status</span>
            <ReportStatusBadge status={report?.status ?? "Draft"} />
          </div>
        </Card>
      </aside>
    </div>
  );
}

/* ---------- Small local building blocks ---------- */

const GRID_COLS = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
  6: "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6",
} as const;

function FormSection({
  title,
  columns = 2,
  children,
}: {
  title: string;
  columns?: keyof typeof GRID_COLS;
  children: React.ReactNode;
}) {
  return (
    <section className={sectionCls}>
      <h2 className="m-0 mb-2.5 text-[15px] font-semibold">{title}</h2>
      <div className={cn("grid gap-x-3 gap-y-2.5", GRID_COLS[columns])}>{children}</div>
    </section>
  );
}

/** A titled cluster of Daily sheet fields; sits beside the others and wraps when space runs out. */
function SheetGroup({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" style={{ flex: `${count} 1 ${count * 104}px` }}>
      <legend className="mb-1.5 p-0 text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</legend>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {children}
      </div>
    </fieldset>
  );
}

function FormActions({
  cancelHref,
  submitLabel,
  draftLabel,
  onDraft,
  submitting,
}: {
  cancelHref: string;
  submitLabel: string;
  draftLabel?: string;
  onDraft: () => void;
  submitting: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <Link href={cancelHref} className="rounded-lg px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100">
        Cancel
      </Link>
      {draftLabel && (
        <button
          type="button"
          disabled={submitting}
          onClick={onDraft}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 disabled:opacity-50"
        >
          {draftLabel}
        </button>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {submitting ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}

function Field({ label, title, children }: { label: string; title?: string; children: React.ReactNode }) {
  return (
    <label title={title} className="flex min-w-0 flex-col gap-1 text-xs font-medium text-gray-700">
      <span className="truncate">{label}</span>
      {children}
    </label>
  );
}

function Output({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "neutral" | "short" | "over";
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3 rounded-lg px-3 py-2",
        tone === "neutral" && "bg-brand-soft",
        tone === "short" && "bg-red-50",
        tone === "over" && "bg-amber-50",
      )}
    >
      <span className="text-xs font-medium text-gray-700">
        {label}
        {hint && <span className="block text-[11px] font-normal text-muted">{hint}</span>}
      </span>
      <output
        className={cn("text-base font-bold tabular-nums", tone === "short" && "text-red-700", tone === "over" && "text-amber-700")}
      >
        {value}
      </output>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 text-right font-medium">{value}</dd>
    </div>
  );
}

function CheckIcon({ type }: { type: "ok" | "warn" | "err" | "todo" }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true, className: "flex-none" } as const;
  if (type === "ok")
    return (
      <svg {...common} stroke="#067647" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12l5 5L20 7" />
      </svg>
    );
  if (type === "warn")
    return (
      <svg {...common} stroke="#B54708" strokeWidth="2.5" strokeLinecap="round">
        <path d="M12 8v5M12 17h.01" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    );
  if (type === "err")
    return (
      <svg {...common} stroke="#B42318" strokeWidth="2.5" strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    );
  return (
    <svg {...common} stroke="#98A2B3" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
    </svg>
  );
}