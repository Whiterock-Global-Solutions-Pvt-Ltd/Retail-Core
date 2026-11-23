"use client";

import { useMemo, useState } from "react";
import { useToday } from "@/lib/utils/use-today";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import type { Business, SalesRecord, Shop } from "@/types/index";
import { MAX_UPLOAD_BYTES, REFUND_WARN_RATIO, formatDate, formatLKR, nextRecordId } from "@/lib/mock/data";
import { saveSalesRecord } from "@/lib/sales/actions";

type CheckType = "ok" | "warn" | "err" | "todo";
interface Check { type: CheckType; text: string }

interface FormState {
  shopId: string;
  /** `null` = not chosen yet; defaults to today once known on the client. */
  date: string | null;
  cash: string;
  card: string;
  other: string;
  refund: string;
  txns: string;
  notes: string;
}

const num = (v: string) => {
  const x = parseFloat(v);
  return Number.isNaN(x) ? 0 : x;
};

const inputCls =
  "h-11 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const amountCls = `${inputCls} text-right tabular-nums`;

export function DailySalesForm({ businesses, shops, existingRecords, currentUser, record }: {
  businesses: Business[];
  shops: Shop[];
  existingRecords: SalesRecord[];
  currentUser: string;
  /** Pass a record to edit it; omit to add a new one. */
  record?: SalesRecord;
}) {
  const router = useRouter();
  const today = useToday() ?? "";
  const bizName = (id: string) => businesses.find((b) => b.id === id)?.name ?? "";
  const options = shops.map((s) => ({ id: s.id, biz: bizName(s.businessId), shop: s.name }));
  const recordShopId = record ? options.find((o) => o.biz === record.biz && o.shop === record.shop)?.id : undefined;
  const str = (n: number | undefined) => (n === undefined ? "" : String(n));
  const [form, setForm] = useState<FormState>({
    shopId: recordShopId ?? options[0]?.id ?? "",
    date: record?.date ?? null,
    cash: str(record?.cash),
    card: str(record?.card),
    other: str(record?.other),
    refund: str(record?.refund),
    txns: str(record?.txns),
    notes: record?.notes ?? "",
  });
  const [file, setFile] = useState<File | null>(null);
    /** Editing a Saved record: it stays Saved, and the change needs a reason (kept in its history) */
  const editingSaved = record?.status === "Saved";
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState<false | "draft" | "submit">(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const salesDate = form.date ?? today;
  const shop = options.find((s) => s.id === form.shopId);
  const total = num(form.cash) + num(form.card) + num(form.other);
  const refund = num(form.refund);
  const net = total - refund;

  const { checks, errors } = useMemo(() => {
    const list: Check[] = [];
    const add = (type: CheckType, text: string) => list.push({ type, text });

    if (form.cash === "" || form.card === "") add("err", "Cash and card sales are required (enter 0 if none)");
    else if ([form.cash, form.card, form.other, form.refund].some((v) => num(v) < 0)) add("err", "Amounts can't be negative");
    else add("ok", "Total calculated from payment methods");

    if (form.txns === "" || parseInt(form.txns, 10) < 0) add("err", "Enter the number of transactions");

    if (!shop) add("err", "Choose a business and shop");
    if (!salesDate) add("err", "Choose a sales date");
    else if (salesDate > today) add("err", "Sales date can't be in the future");
    else if (shop) {
      const dup = existingRecords.some((r) => r.id !== record?.id && r.biz === shop.biz && r.shop === shop.shop && r.date === salesDate);
      add(dup ? "err" : "ok", dup
        ? `A record already exists for ${shop.shop} on ${formatDate(salesDate)}`
        : `No existing record for this shop on ${formatDate(salesDate)}`);
    }

    if (total > 0 && refund > total) add("err", "Refunds can't exceed total sales");
    else if (total > 0 && refund / total > REFUND_WARN_RATIO) {
      add(form.notes.trim() ? "ok" : "warn",
        form.notes.trim() ? "High refund explained in notes" : "Refunds exceed 5% of total — add a note for the reviewer");
    }

    add(file ? "ok" : "todo", file ? "Supporting document attached" : "Supporting document recommended");

        if (editingSaved) add(reason.trim().length >= 3 ? "ok" : "err", "Reason for the change");

    return { checks: list, errors: list.filter((c) => c.type === "err").length };
  }, [form, salesDate, file, shop, total, refund, today, existingRecords, record?.id, editingSaved, reason]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (f && f.size > MAX_UPLOAD_BYTES) {
      setError("File is larger than 10 MB.");
      e.target.value = "";
      setFile(null);
      return;
    }
    setError(null);
    setFile(f);
  };

    const save = async (submit: boolean) => {
    if (submit && errors > 0) {
      setError("Fix the items marked in red before saving.");
      return;
    }
    setError(null);
    setSaving(submit ? "submit" : "draft");
    try {
      // TODO: upload `file` (supporting document) alongside the record once the API supports it.
      const result = await saveSalesRecord({
        shopId: form.shopId,
        date: salesDate,
        cash: num(form.cash),
        card: num(form.card),
        other: num(form.other),
        refund,
        txns: parseInt(form.txns, 10) || 0,
        notes: form.notes.trim(),
        submit,
        // Keep the items already on the record (the Items sold section comes in a later part)
        lines: record?.lines?.map((l) => ({ productId: l.productId, quantity: l.quantity, unitPrice: l.unitPrice })),
      }, record?.id, reason);
      if (!result.ok) {
        setError(result.error);
        setSaving(false);
        return;
      }
      router.push(record ? `/sales/${result.id}` : "/sales");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the record. Try again.");
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-start gap-5">
      <form
        noValidate
        onSubmit={(e) => { e.preventDefault(); save(true); }}
        className="flex min-w-0 flex-[999_1_520px] flex-col gap-5"
      >
        <Fieldset legend="Record details">
          <Field label="Sales record ID">
            <input type="text" readOnly value={record ? record.id : `${nextRecordId(existingRecords, form.shopId)} (auto)`}
              className="h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-muted" />
          </Field>
          <Field label="Business / Shop *">
            <select required value={form.shopId} onChange={set("shopId")} className={inputCls}>
              {options.map((s) => <option key={s.id} value={s.id}>{s.shop}</option>)}
            </select>
          </Field>
          <Field label="Sales date *">
            <input type="date" required max={today} value={salesDate} onChange={set("date")} className={inputCls} />
          </Field>
        </Fieldset>

        <Fieldset legend="Sales amounts (LKR)">
          <Field label="Cash sales *">
            <input type="number" min={0} step="0.01" inputMode="decimal" required value={form.cash} onChange={set("cash")} className={amountCls} />
          </Field>
          <Field label="Card sales *">
            <input type="number" min={0} step="0.01" inputMode="decimal" required value={form.card} onChange={set("card")} className={amountCls} />
          </Field>
          <Field label="Other payment sales">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.other} onChange={set("other")} className={amountCls} />
          </Field>
          <Field label="Refund amount">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.refund} onChange={set("refund")} className={amountCls} />
          </Field>
          <Field label="Number of transactions *">
            <input type="number" min={0} step={1} required value={form.txns} onChange={set("txns")} className={amountCls} />
          </Field>
          <div className="flex flex-col justify-end gap-1.5 rounded-lg bg-indigo-50 px-3.5 py-3">
            <span className="text-[13px] font-medium text-gray-700">Total sales (calculated)</span>
            <output className="text-2xl font-bold tabular-nums">LKR {formatLKR(total)}</output>
            <span className="text-xs text-muted">Net after refunds: LKR {formatLKR(net)}</span>
          </div>
        </Fieldset>

        <fieldset className="m-0 flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5">
          <legend className="px-1.5 text-base font-semibold">Supporting document &amp; notes</legend>
          <label
            className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed p-7 text-center ${
              file ? "border-brand bg-indigo-50" : "border-gray-300 bg-gray-50 hover:bg-gray-100"
            }`}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#475467" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
            </svg>
            <span className="text-sm font-semibold text-brand">{file ? file.name : "Upload POS summary"}</span>
            <span className="text-xs text-muted">
              {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · click to replace` : "Image, PDF or Excel · up to 10 MB"}
            </span>
            <input type="file" accept="image/*,.pdf,.xls,.xlsx" onChange={handleFile} className="sr-only" />
          </label>
          <Field label="Notes">
            <textarea rows={3} value={form.notes} onChange={set("notes")}
              placeholder="Anything the reviewer should know about today's figures"
              className="resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" />
          </Field>
        </fieldset>

        {editingSaved && (
          <fieldset className="m-0 flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-5">
            <legend className="px-1.5 text-base font-semibold">Reason for the change *</legend>
            <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Card total was entered wrong — corrected from the bank slip"
              className="resize-y rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" />
            <span className="text-xs text-amber-900">
              This record is already saved. The reason and what changed are kept in its history
              {record?.review && record.review !== "Not reviewed" ? ", and the review goes back to Not reviewed" : ""}.
            </span>
          </fieldset>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <Link href={record ? `/sales/${record.id}` : "/sales"} className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-semibold text-gray-700 no-underline hover:bg-gray-100">
            Cancel
          </Link>
          {!editingSaved && (
            <button type="button" disabled={!!saving} onClick={() => save(false)}
              className="h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
              {saving === "draft" ? "Saving…" : "Save as draft"}
            </button>
          )}
          <button type="submit" disabled={!!saving}
            className="h-11 rounded-lg border-0 bg-brand px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {saving === "submit" ? "Saving…" : editingSaved ? "Save changes" : "Save"}
          </button>
        </div>
      </form>

      <aside aria-label="Validation and record info" className="flex flex-[1_1_300px] flex-col gap-4">
        <Card>
          <h2 className="m-0 mb-3 text-[15px] font-semibold">Validation</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {checks.map((c) => (
              <li key={c.text} className={`flex items-start gap-2.5 text-[13px] ${CHECK_TEXT[c.type]}`}>
                <CheckIcon type={c.type} />
                <span>{c.text}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="m-0 mb-3 text-[15px] font-semibold">Recorded automatically</h2>
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Row label="Entered by" value={record?.by ?? currentUser} />
            <Row label="Status after saving" value={<span className="font-semibold text-green-700">Saved</span>} />
            <Row label="Review" value="By a manager, after saving" />
          </dl>
          <p className="mb-0 mt-3 text-[13px] leading-relaxed text-muted">
            Saved sales count straight away. Use <strong>Save as draft</strong> if the figures aren&apos;t final.
            Changes after saving need a reason and are kept in the record&apos;s history.
          </p>
          <p className="mb-0 mt-3 text-[13px] leading-relaxed text-muted">
            Once approved, this record can&apos;t be overwritten. Corrections are made as adjustments with a reason and kept in the history.
          </p>
        </Card>
      </aside>
    </div>
  );
}

/* ---------- Small local building blocks ---------- */

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 rounded-xl border border-gray-200 bg-white p-5">
      <legend className="px-1.5 text-base font-semibold">{legend}</legend>
      {children}
    </fieldset>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
      {label}
      {children}
    </label>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 font-medium">{value}</dd>
    </div>
  );
}

const CHECK_TEXT: Record<CheckType, string> = {
  ok: "text-gray-900",
  warn: "text-amber-800",
  err: "text-red-700",
  todo: "text-muted",
};

function CheckIcon({ type }: { type: CheckType }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true, className: "flex-none" } as const;
  switch (type) {
    case "ok":
      return <svg {...common} stroke="#067647" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>;
    case "warn":
      return <svg {...common} stroke="#B54708" strokeWidth="2.5" strokeLinecap="round"><path d="M12 8v5M12 17h.01" /><circle cx="12" cy="12" r="9" /></svg>;
    case "err":
      return <svg {...common} stroke="#B42318" strokeWidth="2.5" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>;
    default:
      return <svg {...common} stroke="#98A2B3" strokeWidth="2"><circle cx="12" cy="12" r="9" /></svg>;
  }
}