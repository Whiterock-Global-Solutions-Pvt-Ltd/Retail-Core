"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { formatDateTime, nextId, todayLocal } from "@/lib/stock";
import {
  EXTRA_FIELDS,
  EXTRA_GROUPS,
  MAX_ATTACHMENT_BYTES,
  NOTE_FIELDS,
  checkReport,
  emptyExtras,
  emptyNotes,
  OTHER_EXPENSE,
  categoryProblem,
  reportExpenseLines,
  reportFigures,
  tidyCategory,
} from "@/lib/reports";
import { currencyOf, formatCurrency, formatSignedCurrency } from "@/lib/currency";
import { addExpenseCategory, createReport, updateReport } from "@/lib/reports/actions";
import type { Business, CurrentUser, Shop } from "@/types";
import type { ExtraNumberKey } from "@/lib/reports";
import type { DailyReport, ReportExtras, ReportInput, ReportNotes } from "@/types/index";
import { ReportStatusBadge } from "./ReportBits";
import { useApp } from "@/components/providers/AppProvider";

interface FormState {
  date: string;
  shopId: string;
  openingCash: string;
  cashSales: string;
  cardSales: string;
  otherSales: string;
  /** Cash expenses, one row each: a category and the amount as typed. They add up to the report's expenses. */
  expenseRows: ExpenseRow[];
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

interface ExpenseRow {
  /** Stable key so removing a row doesn't shuffle the others */
  key: number;
  /** Category name; "" = not chosen yet */
  name: string;
  amount: string;
}

/** The select value that switches a row to typing a new category. */
const NEW_CATEGORY = "__new__";

const inputCls =
  "h-9 w-full min-w-0 rounded-md border border-gray-300 bg-white px-2.5 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const numberCls = `${inputCls} text-right tabular-nums`;
const readOnlyCls = "h-9 w-full min-w-0 rounded-md border border-line bg-gray-50 px-2.5 text-sm text-muted";
const sectionCls = "rounded-xl border border-line bg-white px-4 py-3.5";

const optionalNumber = (v: string) => (v.trim() === "" ? null : Number(v));

export function ReportForm({
  shops,
  reports,
  expenseCategories = [],
  currentUser,
  report,
  initialShopId,
  initialDate,
}: {
  businesses: Business[];
  shops: Shop[];
  /** All reports, for the one-per-shop-per-day check and the next ID */
  reports: DailyReport[];
  /** Cash expense categories for the dropdown (built-in and custom, shared by every shop) */
  expenseCategories?: string[];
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
          expenseRows: reportExpenseLines(report).map((l, i) => ({ key: i, name: l.name, amount: String(l.amount) })),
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
          expenseRows: [{ key: 0, name: "", amount: "" }],
          closingCash: "",
          openingTime: "",
          closingTime: "",
          extras: extrasToForm(emptyExtras()),
          notes: emptyNotes(),
        },
  );
  const [documents, setDocuments] = useState<File[]>([]);
  // Sales › Daily report attachments (Users & Roles): see the saved ones / upload more
  const docs = useApp().access("sales.documents");
  // Dropdown categories (built-in and custom); one typed here joins it for every report
  const [categories, setCategories] = useState<string[]>(expenseCategories);
  // The row typing a new category, if any
  const [newCategory, setNewCategory] = useState<{ key: number; name: string } | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [addingCategory, setAddingCategory] = useState(false);
  const [nextRowKey, setNextRowKey] = useState(() => (report?.extras?.expenseLines?.length ?? 1) + 1);
  const [saving, setSaving] = useState<false | "draft" | "submit">(false);
  const [error, setError] = useState<string | null>(null);

  // Any change clears the last save error, so it never shows after it's been fixed.
  const set =
    (key: Exclude<keyof FormState, "notes" | "extras" | "expenseRows">) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setError(null);
      setForm((f) => ({ ...f, [key]: e.target.value }));
    };
  const setExtra = (key: ExtraNumberKey) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setForm((f) => ({ ...f, extras: { ...f.extras, [key]: e.target.value } }));
  };
  const setRow = (key: number, patch: Partial<ExpenseRow>) => {
    setError(null);
    setForm((f) => ({ ...f, expenseRows: f.expenseRows.map((r) => (r.key === key ? { ...r, ...patch } : r)) }));
  };
  const addRow = () => {
    setForm((f) => ({ ...f, expenseRows: [...f.expenseRows, { key: nextRowKey, name: "", amount: "" }] }));
    setNextRowKey((k) => k + 1);
  };
  const removeRow = (key: number) => {
    setError(null);
    if (newCategory?.key === key) setNewCategory(null);
    setForm((f) => ({ ...f, expenseRows: f.expenseRows.filter((r) => r.key !== key) }));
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
  /** Saves a typed category for every report, then puts it on the row. */
  const saveNewCategory = async () => {
    if (!newCategory) return;
    const name = tidyCategory(newCategory.name);
    const problem = categoryProblem(name);
    if (problem) {
      setCategoryError(`${problem}.`);
      return;
    }
    setCategoryError(null);
    setAddingCategory(true);
    try {
      const result = await addExpenseCategory(name);
      if (!result.ok) {
        setCategoryError(result.error);
        return;
      }
      setCategories((c) => (c.includes(result.name) ? c : [...c, result.name].sort((x, y) => x.localeCompare(y))));
      setRow(newCategory.key, { name: result.name });
      setNewCategory(null);
    } catch {
      setCategoryError("Couldn't add the category. Try again.");
    } finally {
      setAddingCategory(false);
    }
  };

  const categoryOptions = [...categories, OTHER_EXPENSE];
  const currency = currencyOf(shops.find((s) => s.id === form.shopId));
  const money = (n: number) => formatCurrency(n, currency);
  const usedNames = form.expenseRows.map((r) => r.name).filter(Boolean);
  // Rows with an amount, as saved; a row's problem stops the report being saved.
  const expenseLines = form.expenseRows
    .filter((r) => r.name && r.amount.trim() !== "")
    .map((r) => ({ name: r.name, amount: Number(r.amount) }));
  const expenseRowProblem = form.expenseRows.some((r) => !r.name && r.amount.trim() !== "")
    ? "Choose a category for each cash expense"
    : usedNames.length !== new Set(usedNames).size
      ? "The same expense category is chosen twice — put it on one row"
      : null;
  const expenses = expenseLines.reduce((sum, l) => sum + (Number.isFinite(l.amount) ? l.amount : 0), 0);
  const closing = optionalNumber(form.closingCash);
  const figures = reportFigures({
    openingCash: opening ?? 0,
    cashSales: cashSales ?? 0,
    cardSales: cardSales ?? 0,
    otherSales: otherSales ?? 0,
    expenses: expenses ?? 0,
    closingCash: closing ?? 0,
  });
  const allEntered = salesEntered && opening !== null && closing !== null;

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
      expenseLines,
    },
    notes: form.notes,
    documents,
    submit,
  });

  const checks = useMemo(
    () => checkReport(toInput(true), { reports, editing: report, today, currency }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form, reports, report, today, currency],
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
    if (expenseRowProblem) {
      setError(`${expenseRowProblem}.`);
      return;
    }
    const problem = checkReport(payload, { reports, editing: report, today, currency }).find((c) => c.type === "err");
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
          <Field label="Cash expenses" title="Added up from the cash expenses below">
            <input readOnly value={money(expenses)} className={`${readOnlyCls} text-right tabular-nums`} />
          </Field>
          <Field label="Closing cash *" title="Counted in the till at closing">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.closingCash} onChange={set("closingCash")} className={numberCls} />
          </Field>
          <div className="col-span-full grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Output label="Total sales" value={salesEntered ? money(figures.totalSales) : "—"} />
            <Output
              label="Expected cash"
              hint="Opening + cash − expenses"
              value={cashSales !== null && opening !== null ? money(figures.expectedCash) : "—"}
            />
            <Output
              label={
                allEntered && figures.difference !== 0
                  ? figures.difference < 0
                    ? "Difference · short"
                    : "Difference · extra"
                  : "Difference"
              }
              value={allEntered ? formatSignedCurrency(figures.difference, currency) : "—"}
              tone={!allEntered || figures.difference === 0 ? "neutral" : figures.difference < 0 ? "short" : "over"}
            />
          </div>
        </FormSection>

        <section className={sectionCls}>
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[15px] font-semibold">Cash expenses</h2>
            <span className="text-xs text-muted">Paid from the till today · total {money(expenses)}</span>
          </div>
          <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
            {form.expenseRows.map((row, i) => {
              const typing = newCategory?.key === row.key;
              return (
                <div key={row.key} className="flex min-w-0 items-center gap-1.5">
                  {typing ? (
                    <>
                      <input
                        autoFocus
                        aria-label="New category name"
                        placeholder="New category, e.g. Newspapers"
                        maxLength={30}
                        value={newCategory.name}
                        onChange={(e) => {
                          setCategoryError(null);
                          setNewCategory({ key: row.key, name: e.target.value });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            saveNewCategory();
                          } else if (e.key === "Escape") {
                            setNewCategory(null);
                          }
                        }}
                        className={cn(inputCls, "flex-1")}
                      />
                      <button
                        type="button"
                        disabled={addingCategory}
                        onClick={saveNewCategory}
                        className="h-9 flex-none rounded-md bg-brand px-2.5 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {addingCategory ? "…" : "Add"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewCategory(null);
                          setCategoryError(null);
                        }}
                        aria-label="Cancel new category"
                        className="flex size-9 flex-none items-center justify-center rounded-md text-lg leading-none text-muted hover:bg-gray-100"
                      >
                        ×
                      </button>
                    </>
                  ) : (
                    <>
                      <select
                        aria-label={`Expense ${i + 1} category`}
                        value={row.name}
                        onChange={(e) => {
                          if (e.target.value === NEW_CATEGORY) {
                            setCategoryError(null);
                            setNewCategory({ key: row.key, name: "" });
                          } else setRow(row.key, { name: e.target.value });
                        }}
                        className={cn(inputCls, "flex-1", !row.name && "text-muted")}
                      >
                        <option value="">Select category</option>
                        {categoryOptions.map((c) => (
                          <option key={c} value={c} disabled={c !== row.name && usedNames.includes(c)}>
                            {c}
                          </option>
                        ))}
                        <option value={NEW_CATEGORY}>+ New category…</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        placeholder="Amount"
                        aria-label={`Expense ${i + 1} amount`}
                        value={row.amount}
                        onChange={(e) => setRow(row.key, { amount: e.target.value })}
                        className={cn(numberCls, "w-24 flex-none")}
                      />
                      <button
                        type="button"
                        onClick={() => removeRow(row.key)}
                        aria-label={`Remove expense ${i + 1}`}
                        className="flex size-7 flex-none items-center justify-center rounded-md text-lg leading-none text-muted hover:bg-red-50 hover:text-red-700"
                      >
                        ×
                      </button>
                    </>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={addRow}
              className="h-9 justify-self-start rounded-md border border-dashed border-gray-300 bg-white px-3 text-sm font-semibold text-brand hover:border-brand"
            >
              + Add expense
            </button>
          </div>
          {categoryError && (
            <p role="alert" className="m-0 mt-2 text-xs text-red-700">
              {categoryError}
            </p>
          )}
          {expenseRowProblem && <p className="m-0 mt-2 text-xs text-red-700">{expenseRowProblem}.</p>}
        </section>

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
          {docs.add && (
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
          )}
          {(documents.length > 0 || (docs.view && (report?.documentNames.length ?? 0) > 0)) && (
            <ul className="col-span-full m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[13px]">
              {docs.view && report?.documentNames.map((n) => (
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