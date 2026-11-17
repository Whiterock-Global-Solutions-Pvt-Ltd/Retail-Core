"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { formatDateTime, formatMoney, nextId, todayLocal } from "@/lib/stock";
import {
  MAX_ATTACHMENT_BYTES,
  NOTE_FIELDS,
  checkReport,
  emptyNotes,
  findSalesRecord,
  formatSignedLKR,
  reportFigures,
} from "@/lib/reports";
import { createReport, updateReport } from "@/lib/report-actions";
import type { Business, CurrentUser, Shop } from "@/types";
import type { SalesRecord } from "@/types";
import type { DailyReport, ReportInput, ReportNotes } from "@/types/index";
import { ReportStatusBadge } from "./ReportBits";

interface FormState {
  date: string;
  shopId: string;
  openingCash: string;
  expenses: string;
  closingCash: string;
  notes: ReportNotes;
}

const inputCls =
  "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const numberCls = `${inputCls} text-right tabular-nums`;
const readOnlyCls =
  "h-11 w-full rounded-lg border border-line bg-gray-50 px-3 text-right text-sm tabular-nums text-muted";

const optionalNumber = (v: string) => (v.trim() === "" ? null : Number(v));

const formatDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
    new Date(year, month - 1, day),
  );
};

export function ReportForm({
  businesses,
  shops,
  reports,
  sales,
  currentUser,
  report,
  initialShopId,
  initialDate,
}: {
  businesses: Business[];
  shops: Shop[];
  /** All reports, for the one-per-shop-per-day check and the next ID */
  reports: DailyReport[];
  /** Daily sales records — the report's sales figures come from these */
  sales: SalesRecord[];
  currentUser: CurrentUser;
  /** Pass a report to edit it; leave out to submit a new one. */
  report?: DailyReport;
  /** Pre-fill from a link such as /daily-reports/new?shop=s4&date=2026-11-16 */
  initialShopId?: string;
  initialDate?: string;
}) {
  const router = useRouter();
  const shopLabel = (shopId: string) => {
    const shop = shops.find((s) => s.id === shopId);
    if (!shop) return shopId;
    const business = businesses.find((b) => b.id === shop.businessId);
    return business ? `${business.name} / ${shop.name}` : shop.name;
  };
  const [today] = useState(todayLocal);
  const canDraft = !report || report.status === "Draft";

  const [form, setForm] = useState<FormState>(() =>
    report
      ? {
          date: report.date,
          shopId: report.shopId,
          openingCash: String(report.openingCash),
          expenses: String(report.expenses),
          closingCash: String(report.closingCash),
          notes: { ...report.notes },
        }
      : {
          date: initialDate && initialDate <= today ? initialDate : today,
          shopId: shops.some((s) => s.id === initialShopId) ? initialShopId! : (shops[0]?.id ?? ""),
          openingCash: "",
          expenses: "",
          closingCash: "",
          notes: emptyNotes(),
        },
  );
  const [documents, setDocuments] = useState<File[]>([]);
  const [saving, setSaving] = useState<false | "draft" | "submit">(false);
  const [error, setError] = useState<string | null>(null);

  // Any change clears the last save error, so it never shows after it's been fixed.
  const set =
    (key: Exclude<keyof FormState, "notes">) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setError(null);
      setForm((f) => ({ ...f, [key]: e.target.value }));
    };
  const setNote = (key: keyof ReportNotes) => (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setError(null);
    setForm((f) => ({ ...f, notes: { ...f.notes, [key]: e.target.value } }));
  };

  const sale = findSalesRecord(sales, form.shopId, form.date);
  const opening = optionalNumber(form.openingCash);
  const expenses = optionalNumber(form.expenses);
  const closing = optionalNumber(form.closingCash);
  const figures = reportFigures({
    openingCash: opening ?? 0,
    cashSales: sale?.cash ?? 0,
    cardSales: sale?.card ?? 0,
    otherSales: sale?.other ?? 0,
    expenses: expenses ?? 0,
    closingCash: closing ?? 0,
  });
  const allEntered = !!sale && opening !== null && expenses !== null && closing !== null;

  const toInput = (submit: boolean): ReportInput => ({
    date: form.date,
    shopId: form.shopId,
    openingCash: opening,
    expenses,
    closingCash: closing,
    notes: form.notes,
    documents,
    submit,
  });

  const checks = useMemo(
    () => checkReport(toInput(true), { reports, sales, editing: report, today }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form, reports, sales, report, today],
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
    const problem = checkReport(payload, { reports, sales, editing: report, today }).find((c) => c.type === "err");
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
      router.push(`/daily-reports/${result.id}`);
      router.refresh();
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error ? err.message : "Couldn't save the report. Try again.");
    }
  };

  const submitLabel = report && report.status !== "Draft" ? "Resubmit report" : "Submit report";

  return (
    <div className="flex flex-wrap items-start gap-5">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save(true);
        }}
        className="flex min-w-0 flex-[999_1_520px] flex-col gap-5"
      >
        {report?.status === "Rejected" && report.review && (
          <div role="note" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p className="m-0 font-semibold">
              Rejected by {report.review.by} on {formatDateTime(report.review.at)}
            </p>
            <p className="m-0 mt-1">{report.review.comment}</p>
          </div>
        )}

        <FormSection title="Report details">
          <Field label="Report ID">
            <input
              readOnly
              value={report ? report.id : `${nextId("DR", reports.map((r) => r.id), 4)} (auto)`}
              className="h-11 rounded-lg border border-line bg-gray-50 px-3 text-sm text-muted"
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
            <input
              readOnly
              value={report?.preparedBy ?? currentUser.fullName}
              className="h-11 rounded-lg border border-line bg-gray-50 px-3 text-sm text-muted"
            />
          </Field>
        </FormSection>

        <FormSection title="Cash & sales" columns={3}>
          {!sale && (
            <div className="col-span-full rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] text-amber-900">
              No daily sales have been entered for {shopLabel(form.shopId)} on {formatDate(form.date)}.{" "}
              <Link href="/sales/new" className="font-semibold text-amber-900">
                Add daily sales
              </Link>{" "}
              first — you can save this report as a draft meanwhile.
            </div>
          )}
          <Field label="Opening cash balance *">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.openingCash} onChange={set("openingCash")} className={numberCls} />
          </Field>
          <Field label="Total cash sales" hint={sale ? `From sales ${sale.id}` : "From sales"}>
            <input readOnly value={sale ? formatMoney(sale.cash) : "—"} className={readOnlyCls} />
          </Field>
          <Field label="Total card sales" hint={sale ? `From sales ${sale.id}` : "From sales"}>
            <input readOnly value={sale ? formatMoney(sale.card) : "—"} className={readOnlyCls} />
          </Field>
          <Field label="Other payment sales" hint={sale ? `From sales ${sale.id}` : "From sales"}>
            <input readOnly value={sale ? formatMoney(sale.other) : "—"} className={readOnlyCls} />
          </Field>
          <Output label="Total sales" value={sale ? `LKR ${formatMoney(figures.totalSales)}` : "—"} />
          <Field label="Cash expenses paid out *" hint="Paid from the till today (0 if none)">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.expenses} onChange={set("expenses")} className={numberCls} />
          </Field>
          <Output
            label="Expected cash balance"
            value={sale && opening !== null && expenses !== null ? `LKR ${formatMoney(figures.expectedCash)}` : "—"}
            hint="Opening + cash sales − expenses"
          />
          <Field label="Closing cash balance *" hint="Counted in the till at closing">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.closingCash} onChange={set("closingCash")} className={numberCls} />
          </Field>
          <Output
            label="Cash difference"
            value={allEntered ? `LKR ${formatSignedLKR(figures.difference)}` : "—"}
            tone={!allEntered || figures.difference === 0 ? "neutral" : figures.difference < 0 ? "short" : "over"}
            hint={
              allEntered && figures.difference !== 0
                ? figures.difference < 0
                  ? "Till is short"
                  : "Till is over"
                : undefined
            }
          />
        </FormSection>

        <FormSection title="Operational notes" columns={1}>
          {NOTE_FIELDS.map((n) => (
            <Field
              key={n.key}
              label={n.key === "general" && allEntered && figures.difference !== 0 ? `${n.label} *` : n.label}
            >
              <textarea
                rows={n.key === "general" ? 3 : 2}
                value={form.notes[n.key]}
                onChange={setNote(n.key)}
                placeholder={n.placeholder}
                className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </Field>
          ))}
        </FormSection>

        <FormSection title="Supporting documents" columns={1}>
          <Field label="Attachments">
            <span className="relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed border-gray-300 bg-gray-50 p-6 text-center hover:bg-gray-100">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#475467" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
              </svg>
              <span className="text-sm font-semibold text-brand">Click to upload</span>
              <span className="text-xs text-muted">Cash count sheet, POS Z-report · up to 10 MB each</span>
              <input type="file" multiple onChange={handleDocuments} className="absolute inset-0 cursor-pointer opacity-0" />
            </span>
          </Field>
          {(documents.length > 0 || (report?.documentNames.length ?? 0) > 0) && (
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px]">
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
          cancelHref={report ? `/daily-reports/${report.id}` : "/daily-reports"}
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

function FormSection({
  title,
  columns = 2,
  children,
}: {
  title: string;
  columns?: 1 | 2 | 3;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="m-0 mb-4 text-[15px] font-semibold">{title}</h2>
      <div className={cn("grid gap-4", columns === 1 ? "grid-cols-1" : columns === 3 ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 sm:grid-cols-2")}>
        {children}
      </div>
    </section>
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

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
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
        "flex flex-col justify-end gap-1 rounded-lg px-3.5 py-3",
        tone === "neutral" && "bg-indigo-50",
        tone === "short" && "bg-red-50",
        tone === "over" && "bg-amber-50",
      )}
    >
      <span className="text-[13px] font-medium text-gray-700">{label}</span>
      <output
        className={cn("text-xl font-bold tabular-nums", tone === "short" && "text-red-700", tone === "over" && "text-amber-700")}
      >
        {value}
      </output>
      {hint && <span className="text-xs text-muted">{hint}</span>}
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