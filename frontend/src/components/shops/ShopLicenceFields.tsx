"use client";

import { FileBadge, Plus, Trash2 } from "lucide-react";
import { FormSection, SelectField, TextAreaField, TextField } from "@/components";
import { AttachmentsField, Suggestions } from "@/components/property/PropertyParts";
import { LICENCE_TYPES, type NewLicenceInput } from "@/lib/property";

/** One licence row in the form, with a stable key so removing one doesn't shuffle the others. */
export type LicenceEntry = NewLicenceInput & { key: number };

/** Form field name (and error key) for one licence field, e.g. "licence_0_expiryDate". */
export const licenceFieldName = (index: number, field: keyof NewLicenceInput) => `licence_${index}_${field}`;

interface ShopLicenceFieldsProps {
  value: LicenceEntry[];
  onChange: (next: LicenceEntry[]) => void;
  onAdd: () => void;
  onRemove: (key: number) => void;
  /** Keyed by licenceFieldName() */
  errors: Record<string, string>;
}

/**
 * "Licences" card on the Add shop form: register the shop's licences and permits in the same step.
 * Same fields as Property › Licences › Add licence (the shop is the one being added). Optional.
 */
export function ShopLicenceFields({ value, onChange, onAdd, onRemove, errors }: ShopLicenceFieldsProps) {
  function set<K extends keyof NewLicenceInput>(key: number, field: K, v: NewLicenceInput[K]) {
    onChange(value.map((l) => (l.key === key ? { ...l, [field]: v } : l)));
  }

  return (
    <FormSection
      title="Licences"
      description="Optional. Trade licences, permits and certificates the shop must hold. They're saved to Property › Licences, with a warning before each one expires."
      columns={1}
    >
      {/* One suggestion list shared by every "Licence type" box */}
      <Suggestions id="shop-licence-types" options={LICENCE_TYPES} />

      {value.length === 0 && (
        <p className="m-0 flex items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-3 text-sm text-muted">
          <FileBadge className="size-4 shrink-0" aria-hidden="true" />
          No licences added. You can also add them later from Property › Licences.
        </p>
      )}

      {value.map((l, i) => {
        const name = (field: keyof NewLicenceInput) => licenceFieldName(i, field);
        const text = (field: Exclude<keyof NewLicenceInput, "documents" | "status">) => ({
          name: name(field),
          value: l[field],
          error: errors[name(field)],
          onChange: (e: { target: { value: string } }) => set(l.key, field, e.target.value),
        });

        return (
          <div key={l.key} className="flex flex-col gap-3 rounded-lg border border-line p-3.5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="m-0 text-sm font-semibold">
                Licence {i + 1}
                {l.type.trim() && <span className="font-normal text-muted"> · {l.type.trim()}</span>}
              </h3>
              <button
                type="button"
                onClick={() => onRemove(l.key)}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Remove
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <TextField label="Licence type" required list="shop-licence-types" placeholder="e.g. Trade licence" {...text("type")} />
              <TextField label="Licence number" placeholder="As printed on the licence" {...text("licenceNumber")} />
              <div className="md:col-span-2">
                <TextField label="Issuing authority" required placeholder="e.g. Municipal Council, Fire Brigade" {...text("authority")} />
              </div>
              <TextField label="Issue date" type="date" required {...text("issueDate")} />
              <TextField label="Expiry date" type="date" required min={l.issueDate || undefined} {...text("expiryDate")} />
              <div className="md:col-span-2">
                <SelectField
                  label="Status"
                  name={name("status")}
                  value={l.status}
                  onChange={(e) => set(l.key, "status", e.target.value === "Pending" ? "Pending" : "Active")}
                  options={[
                    { value: "Active", label: "Active (issued)" },
                    { value: "Pending", label: "Pending (applied for / renewal in progress)" },
                  ]}
                  hint="“Expiring soon” and “Expired” are shown automatically from the expiry date."
                  error={errors[name("status")]}
                />
              </div>
            </div>

            <TextAreaField label="Notes" rows={2} placeholder="Inspection dates, conditions, reminders…" {...text("notes")} />
            <AttachmentsField label="Licence copy" value={l.documents} onChange={(files) => set(l.key, "documents", files)} />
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
          {value.length === 0 ? "Add a licence" : "Add another licence"}
        </button>
      </div>
    </FormSection>
  );
}
