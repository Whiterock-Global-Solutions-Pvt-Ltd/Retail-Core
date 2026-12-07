"use client";

import type { ReactNode } from "react";
import { Plus, Trash2, Truck } from "lucide-react";
import { FormSection, SelectField, TextAreaField, TextField } from "@/components";
import { PAYMENT_TERMS, SUPPLIER_CATEGORIES, type NewSupplierInput } from "@/lib/suppliers";

/** One supplier row in the form, with a stable key so removing one doesn't shuffle the others. */
export type SupplierEntry = NewSupplierInput & { key: number };

/** Form field name (and error key) for one supplier field, e.g. "supplier_0_company". */
export const supplierFieldName = (index: number, field: keyof NewSupplierInput) => `supplier_${index}_${field}`;

interface ShopSupplierFieldsProps {
  value: SupplierEntry[];
  onChange: (next: SupplierEntry[]) => void;
  onAdd: () => void;
  onRemove: (key: number) => void;
  /** Keyed by supplierFieldName() */
  errors: Record<string, string>;
}

/**
 * "Suppliers" card on the Add shop form: add the shop's suppliers in the same step.
 * Same fields as Suppliers › Add supplier, without the tax number. Optional: a shop can have none.
 */
export function ShopSupplierFields({ value, onChange, onAdd, onRemove, errors }: ShopSupplierFieldsProps) {
  function set(key: number, field: keyof NewSupplierInput, v: string) {
    onChange(value.map((s) => (s.key === key ? { ...s, [field]: v } : s)));
  }

  return (
    <FormSection
      title="Suppliers"
      description="Optional. Add the suppliers that deliver stock to this shop. They're saved to Suppliers with the shop."
      columns={1}
    >
      {value.length === 0 && (
        <p className="m-0 flex items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-3 text-sm text-muted">
          <Truck className="size-4 shrink-0" aria-hidden="true" />
          No suppliers added. You can also add them later from Suppliers.
        </p>
      )}

      {value.map((s, i) => {
        const name = (field: keyof NewSupplierInput) => supplierFieldName(i, field);
        const err = (field: keyof NewSupplierInput) => errors[name(field)];
        const text = (field: keyof NewSupplierInput) => ({
          name: name(field),
          value: s[field],
          error: err(field),
          onChange: (e: { target: { value: string } }) => set(s.key, field, e.target.value),
        });

        return (
          <div key={s.key} className="flex flex-col gap-3 rounded-lg border border-line p-3.5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="m-0 text-sm font-semibold">
                Supplier {i + 1}
                {s.name.trim() && <span className="font-normal text-muted"> · {s.name.trim()}</span>}
              </h3>
              <button
                type="button"
                onClick={() => onRemove(s.key)}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Remove
              </button>
            </div>

            {/* Supplier information */}
            <SubHeading>Supplier information</SubHeading>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <TextField
                label="Supplier name"
                required
                placeholder="e.g. Lanka Fresh"
                hint="The name your team uses day to day"
                {...text("name")}
              />
              <TextField
                label="Company name"
                required
                placeholder="e.g. Lanka Fresh Distributors (Pvt) Ltd"
                hint="Registered name, as on invoices"
                {...text("company")}
              />
              <SelectField
                label="Supplier category"
                required
                placeholder="Select category"
                options={SUPPLIER_CATEGORIES}
                {...text("category")}
              />
              <SelectField
                label="Supplier status"
                name={name("status")}
                options={["Active", "Inactive"]}
                value={s.status}
                onChange={(e) => set(s.key, "status", e.target.value)}
                hint="Inactive suppliers can't be picked on new purchases"
              />
            </div>

            {/* Contact details */}
            <SubHeading>Contact details</SubHeading>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <TextField label="Contact person" required placeholder="Full name" {...text("contactPerson")} />
              <TextField
                label="Phone number"
                type="tel"
                inputMode="tel"
                required
                placeholder="077 123 4567"
                {...text("phone")}
              />
              <TextField
                label="Email address"
                type="email"
                placeholder="orders@supplier.lk"
                hint="Optional"
                {...text("email")}
              />
              <TextField label="City" required placeholder="e.g. Colombo" {...text("city")} />
              <div className="md:col-span-2 xl:col-span-4">
                <TextField label="Business address" placeholder="Street address (optional)" {...text("address")} />
              </div>
            </div>

            {/* Bank details + payment terms */}
            <SubHeading hint="Optional. Used when you pay this supplier by bank transfer.">Bank details & payment terms</SubHeading>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <TextField label="Bank name" placeholder="e.g. Bank of Ceylon" {...text("bankName")} />
              <TextField label="Bank account name" placeholder="Name on the account" {...text("bankAccountName")} />
              <TextField
                label="Bank account number"
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 0071234521"
                {...text("bankAccountNumber")}
              />
              <SelectField
                label="Payment terms"
                required
                placeholder="Select payment terms"
                options={PAYMENT_TERMS}
                hint="“Net 30 days” = pay within 30 days of the purchase"
                {...text("paymentTerms")}
              />
            </div>

            <TextAreaField
              label="Notes"
              placeholder="Delivery days, discounts, who to call… (optional)"
              rows={2}
              {...text("notes")}
            />
          </div>
        );
      })}

      <div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover"
        >
          <Plus className="size-4" aria-hidden="true" />
          {value.length === 0 ? "Add a supplier" : "Add another supplier"}
        </button>
      </div>
    </FormSection>
  );
}

function SubHeading({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="-mb-2 border-t border-line pt-3 first:border-t-0">
      <h4 className="m-0 text-[13px] font-semibold uppercase tracking-wide text-muted">{children}</h4>
      {hint && <p className="m-0 mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
