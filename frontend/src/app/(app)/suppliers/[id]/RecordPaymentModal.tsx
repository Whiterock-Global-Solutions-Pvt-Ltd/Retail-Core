"use client";

import { useState, type FormEvent } from "react";
import { Button, Modal, SelectField, TextField } from "@/components";
import { formatCurrency } from "@/lib/utils";
import { PAYMENT_METHODS, balanceOf, type PaymentMethod, type SupplierPurchase } from "@/lib/suppliers";

export interface NewPayment {
  purchaseId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  reference?: string;
}

/** Today as "yyyy-mm-dd" in the user's own time zone. */
function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

interface RecordPaymentModalProps {
  /** Purchase orders that still have a balance. */
  unpaid: SupplierPurchase[];
  onClose: () => void;
  onSave: (payment: NewPayment) => void;
}

/**
 * Render this only while it should be open ({open && <RecordPaymentModal …/>}),
 * so the form starts fresh every time and "today" is read in the browser.
 */
export function RecordPaymentModal({ unpaid, onClose, onSave }: RecordPaymentModalProps) {
  const [purchaseId, setPurchaseId] = useState(unpaid[0]?.id ?? "");
  const selected = unpaid.find((p) => p.id === purchaseId);
  const [amount, setAmount] = useState(selected ? String(balanceOf(selected)) : "");
  const [method, setMethod] = useState<PaymentMethod>("Bank transfer");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const value = Number(amount);
    const found: Record<string, string> = {};

    if (!selected) found.purchase = "Select a purchase order.";
    if (!value || value <= 0) found.amount = "Enter an amount greater than 0.";
    else if (selected && value > balanceOf(selected)) {
      found.amount = `Can't be more than the balance of ${formatCurrency(balanceOf(selected))}.`;
    }
    if (!data.date) found.date = "Enter the payment date.";
    if (method !== "Cash" && !data.reference?.trim()) {
      found.reference = method === "Cheque" ? "Enter the cheque number." : "Enter the transfer reference.";
    }

    setErrors(found);
    if (Object.keys(found).length > 0 || !selected) return;

    onSave({
      purchaseId: selected.id,
      amount: value,
      date: data.date,
      method,
      reference: data.reference?.trim() || undefined,
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Record payment"
      description="Payments are recorded against a purchase order and reduce the outstanding balance."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="record-payment-form">
            Save payment
          </Button>
        </>
      }
    >
      <form id="record-payment-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Purchase order"
          name="purchase"
          required
          full
          value={purchaseId}
          onChange={(e) => {
            const next = unpaid.find((p) => p.id === e.target.value);
            setPurchaseId(e.target.value);
            setAmount(next ? String(balanceOf(next)) : "");
          }}
          options={unpaid.map((p) => ({
            value: p.id,
            label: `${p.id} · ${p.shop} · balance ${formatCurrency(balanceOf(p))}`,
          }))}
          error={errors.purchase}
        />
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
          error={errors.amount}
        />
        <TextField label="Payment date" name="date" type="date" required defaultValue={todayLocal()} error={errors.date} />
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
          placeholder={method === "Cheque" ? "e.g. CHQ 004513" : method === "Cash" ? "Optional" : "e.g. BOC-TRF-88124"}
          error={errors.reference}
        />
      </form>
    </Modal>
  );
}