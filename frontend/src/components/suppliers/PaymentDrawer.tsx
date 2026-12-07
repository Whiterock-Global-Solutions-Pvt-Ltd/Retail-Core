"use client";

import { useRef, useState, type FormEvent } from "react";
import { FileText, Paperclip, X } from "lucide-react";
import { Alert, Button, SelectField, TextField } from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { formatCurrency, formatDate } from "@/lib/utils";
import { todayLocal } from "@/lib/utils/dates";
import { recordSupplierPayment } from "@/lib/suppliers/actions";
import {
  PAYMENT_METHODS,
  balanceOf,
  formatFileSize,
  type PaymentMethod,
  type SupplierPurchase,
  type SupplierRecord,
} from "@/lib/suppliers";
import { useApp } from "@/components/providers/AppProvider";

const MAX_FILES = 5;
const MAX_MB = 10;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

interface PaymentDrawerProps {
  suppliers: SupplierRecord[];
  /** Purchase orders that still have a balance */
  unpaid: SupplierPurchase[];
  /** Fix the supplier (supplier profile) */
  supplierId?: string;
  /** Pre-select an order (the "Pay" button on a row) */
  purchaseId?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/**
 * Record a payment against a purchase order. Mount it only while open,
 * so the form starts fresh and "today" is read in the browser.
 */
export function PaymentDrawer({
  suppliers,
  unpaid,
  supplierId: fixedSupplier,
  purchaseId: preset,
  onClose,
  onSaved,
}: PaymentDrawerProps) {
  const presetPo = unpaid.find((p) => p.id === preset);
  const [supplierId, setSupplierId] = useState(fixedSupplier ?? presetPo?.supplierId ?? "");
  const orders = unpaid.filter((p) => p.supplierId === supplierId);
  const [purchaseId, setPurchaseId] = useState(presetPo?.id ?? orders[0]?.id ?? "");
  const selected = orders.find((p) => p.id === purchaseId);
  const [amount, setAmount] = useState(selected ? String(balanceOf(selected)) : "");
  const [date, setDate] = useState(todayLocal);
  const [method, setMethod] = useState<PaymentMethod>("Bank transfer");
  const [reference, setReference] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const canAttach = useApp().access("suppliers.documents").add;
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Only suppliers that are owed money
  const owed = suppliers.filter((s) => unpaid.some((p) => p.supplierId === s.id));
  const pickOrder = (po?: SupplierPurchase) => {
    setPurchaseId(po?.id ?? "");
    setAmount(po ? String(balanceOf(po)) : "");
  };

  // Add picked files to the list (skips duplicates, too-big files and anything past the limit)
  function addFiles(picked: File[]) {
    setError("");
    const tooBig = picked.filter((f) => f.size > MAX_MB * 1024 * 1024);
    const ok = picked.filter(
      (f) => f.size <= MAX_MB * 1024 * 1024 && !files.some((x) => x.name === f.name && x.size === f.size),
    );
    const next = [...files, ...ok].slice(0, MAX_FILES);
    setFiles(next);
    if (tooBig.length) setError(`${tooBig.map((f) => f.name).join(", ")} is over ${MAX_MB} MB.`);
    else if (files.length + ok.length > MAX_FILES) setError(`You can attach up to ${MAX_FILES} files.`);
    if (fileInput.current) fileInput.current.value = ""; // lets the same file be picked again after removing it
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selected) return setError("Choose a purchase order.");
    setError("");
    setSaving(true);
    const result = await recordSupplierPayment({
      purchaseId: selected.id,
      amount: Number(amount),
      date,
      method,
      reference,
      // TODO (Django): send the File objects as multipart/form-data
      attachments: files.map((f) => ({ name: f.name, sizeKb: Math.max(1, Math.round(f.size / 1024)) })),
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved(`${result.id}: ${formatCurrency(Number(amount))} paid on ${selected.id}.`);
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title="Record payment"
      description="Payments are recorded against a purchase order and reduce what you owe."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="supplier-payment-form" disabled={saving || !selected}>
            {saving ? "Saving…" : "Save payment"}
          </Button>
        </>
      }
    >
      <form id="supplier-payment-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div className="col-span-full">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        {!fixedSupplier && (
          <SelectField
            label="Supplier"
            name="supplier"
            required
            full
            placeholder={owed.length ? "Select supplier" : "Nothing is owed to any supplier"}
            value={supplierId}
            onChange={(e) => {
              setSupplierId(e.target.value);
              pickOrder(unpaid.find((p) => p.supplierId === e.target.value));
            }}
            options={owed.map((s) => ({ value: s.id, label: s.name }))}
          />
        )}
        <SelectField
          label="Purchase order"
          name="purchase"
          required
          full
          disabled={orders.length === 0}
          placeholder={supplierId && orders.length === 0 ? "No unpaid orders" : undefined}
          value={purchaseId}
          onChange={(e) => pickOrder(orders.find((p) => p.id === e.target.value))}
          options={orders.map((p) => ({
            value: p.id,
            label: `${p.id} · ${p.shop} · balance ${formatCurrency(balanceOf(p))}${p.status === "Overdue" ? " · overdue" : ""}`,
          }))}
        />
        {selected && (
          <p className="col-span-full -mt-2 text-xs text-muted">
            Ordered {formatDate(selected.date)} · due {formatDate(selected.dueDate)} · total{" "}
            {formatCurrency(selected.total)}, paid {formatCurrency(selected.paid)}
          </p>
        )}
        <TextField
          label="Amount (LKR)"
          name="amount"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          hint={selected ? `Balance due: ${formatCurrency(balanceOf(selected))}` : undefined}
        />
        <TextField
          label="Payment date"
          name="date"
          type="date"
          required
          min={selected?.date}
          max={todayLocal()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <SelectField
          label="Payment method"
          name="method"
          value={method}
          onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          options={PAYMENT_METHODS}
        />
        <TextField
          label={method === "Cheque" ? "Cheque number" : "Reference"}
          name="reference"
          required={method !== "Cash"}
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder={method === "Cheque" ? "e.g. CHQ 004513" : method === "Cash" ? "Optional" : "e.g. BOC-TRF-88124"}
        />

        {/* Receipt / bank slip / cheque copy: needs Suppliers › Supplier documents: Add */}
        {canAttach && (
        <div className="col-span-full flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-ink-2">
            {method === "Cheque" ? "Cheque copy" : method === "Cash" ? "Receipt" : "Bank slip / receipt"}{" "}
            <span className="font-normal text-muted">(optional)</span>
          </span>
          <label
            className={
              "flex cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-dashed border-line-strong bg-gray-50 px-4 py-3 hover:border-brand" +
              (files.length >= MAX_FILES ? " pointer-events-none opacity-50" : "")
            }
          >
            <Paperclip className="size-5 shrink-0 text-muted" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="text-sm font-semibold text-brand">Click to attach files</span>
              <span className="text-xs text-muted">
                PDF or image · up to {MAX_MB} MB each · max {MAX_FILES} files
              </span>
            </span>
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              multiple
              disabled={files.length >= MAX_FILES}
              className="sr-only"
              onChange={(e) => addFiles(Array.from(e.target.files ?? []))}
            />
          </label>
          {files.length > 0 && (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
              {files.map((f, i) => (
                <li key={`${f.name}-${f.size}`} className="flex items-center gap-2.5 px-3 py-2 text-sm">
                  <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate" title={f.name}>
                    {f.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted">
                    {formatFileSize(Math.max(1, Math.round(f.size / 1024)))}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-gray-100 hover:text-ink"
                    aria-label={`Remove ${f.name}`}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        )}
      </form>
    </Drawer>
  );
}