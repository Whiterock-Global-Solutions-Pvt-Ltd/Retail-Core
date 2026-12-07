"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import {
  Alert,
  FileUploadField,
  FormActions,
  FormSection,
  KeyValueList,
  SelectField,
  TextAreaField,
  TextField,
  TwoColumn,
  useApp,
} from "@/components";
import { formatCurrency, formatDate } from "@/lib/utils";
import { mockSupplierRecords } from "@/lib/mock/data";
import {
  PAYMENT_TERMS,
  SUPPLIER_CATEGORIES,
  formatFileSize,
  type SupplierDocument,
  type SupplierRecord,
} from "@/lib/suppliers";

/** Field name → error message. */
type FieldErrors = Record<string, string>;

function withoutKey(errors: FieldErrors, key: string): FieldErrors {
  const copy = { ...errors };
  delete copy[key];
  return copy;
}

function validate(data: Record<string, string>, currentId?: string): FieldErrors {
  const errors: FieldErrors = {};
  const phone = (data.phone ?? "").replace(/[\s-]/g, "");
  const account = (data.bank_account_number ?? "").replace(/[\s-]/g, "");
  const company = (data.company ?? "").trim().toLowerCase();

  if (!data.name?.trim()) errors.name = "Enter the supplier name.";
  if (!company) {
    errors.company = "Enter the registered company name.";
  } else if (mockSupplierRecords.some((s) => s.company.toLowerCase() === company && s.id !== currentId)) {
    // TODO: the API should also reject duplicates
    errors.company = "A supplier with this company name already exists.";
  }
  if (!data.category) errors.category = "Select a supplier category.";
  if (!data.contact_person?.trim()) errors.contact_person = "Enter the contact person's name.";
  if (!/^0\d{9}$/.test(phone)) errors.phone = "Enter 10 digits starting with 0, e.g. 077 123 4567.";
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) errors.email = "Enter a valid email address.";
  if (!data.city?.trim()) errors.city = "Enter the city.";
  if (!data.payment_terms) errors.payment_terms = "Select the payment terms agreed with this supplier.";

  // Bank details are optional, but if some are filled they must make sense together
  if (account && !/^\d{6,18}$/.test(account)) {
    errors.bank_account_number = "Account number should be 6–18 digits.";
  }
  if (account && !data.bank_name?.trim()) errors.bank_name = "Enter the bank name for this account.";
  if (!account && data.bank_name?.trim()) {
    errors.bank_account_number = "Enter the account number, or clear the bank name.";
  }
  return errors;
}

interface SupplierFormProps {
  /** Pass a supplier to edit it. Leave it out to add a new one. */
  supplier?: SupplierRecord;
  /** Documents already uploaded (edit mode). */
    documents?: SupplierDocument[];
  /** Amount still owed to this supplier (edit mode), to warn before making them inactive */
  outstanding?: number;
}

/** One form for both "Add supplier" and "Edit supplier". */
export function SupplierForm({ supplier, documents = [], outstanding = 0 }: SupplierFormProps) {
  const isEdit = supplier !== undefined;
  const router = useRouter();
  const { user, access } = useApp();
  // Suppliers › Supplier documents (Users & Roles): see the saved ones / upload more
  const docs = access("suppliers.documents");
  const [status, setStatus] = useState(supplier?.status ?? "Active");

  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Warn before closing the tab or refreshing with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function clearError(name: string) {
    if (errors[name]) setErrors((prev) => withoutKey(prev, name));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data: Record<string, string> = {};
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string") data[key] = value.trim(); // skip the file input
    });

    const found = validate(data, supplier?.id);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      // TODO: send as multipart/form-data so the attached files go with it, e.g.
      // const body = new FormData(form);
      // files.forEach((f) => body.append("documents", f));
      // const res = await fetch(`${API_URL}/suppliers/${isEdit ? `${supplier.id}/` : ""}`, {
      //   method: isEdit ? "PUT" : "POST",
      //   body,
      // });
      // if (!res.ok) throw new Error();
      console.log(isEdit ? "Update supplier" : "Create supplier", data, files.map((f) => f.name));

      setDirty(false);
      router.push(isEdit ? `/suppliers/${supplier.id}` : "/suppliers");
      router.refresh();
    } catch {
      setSaveError("The supplier could not be saved. Check your connection and try again.");
      setSaving(false);
    }
  }

  const errorCount = Object.keys(errors).length;

  return (
    <TwoColumn
      main={
        <form
          noValidate
          onSubmit={handleSubmit}
          onChange={(e) => {
            setDirty(true);
            clearError((e.target as EventTarget & { name?: string }).name ?? "");
          }}
          className="flex flex-col gap-5"
        >
          {errorCount > 0 && (
            <Alert tone="danger">
              Please fix {errorCount === 1 ? "1 field" : `${errorCount} fields`} marked in red before saving.
            </Alert>
          )}
          {saveError && <Alert tone="danger">{saveError}</Alert>}

          <FormSection title="Supplier information" columns={2}>
            <TextField
              label="Supplier name"
              name="name"
              required
              placeholder="e.g. Lanka Fresh"
              hint="The name your team uses day to day"
              defaultValue={supplier?.name}
              error={errors.name}
            />
            <TextField
              label="Company name"
              name="company"
              required
              placeholder="e.g. Lanka Fresh Distributors (Pvt) Ltd"
              hint="Registered name, as on invoices"
              defaultValue={supplier?.company}
              error={errors.company}
            />
            <SelectField
              label="Supplier category"
              name="category"
              required
              placeholder="Select category"
              options={SUPPLIER_CATEGORIES}
              defaultValue={supplier?.category ?? ""}
              error={errors.category}
            />
                        <SelectField
              label="Supplier status"
              name="status"
              options={["Active", "Inactive"]}
              value={status}
              onChange={(e) => setStatus(e.target.value as "Active" | "Inactive")}
              hint="Inactive suppliers can't be picked on new purchases"
            />
            {status === "Inactive" && outstanding > 0 && (
              <div className="col-span-full">
                <Alert tone="warning">
                  You still owe this supplier <strong>{formatCurrency(outstanding)}</strong>. They can be made inactive, but
                  the unpaid orders stay open, so keep recording payments until the balance is zero.
                </Alert>
              </div>
            )}
          </FormSection>

          <FormSection title="Contact details" columns={2}>
            <TextField
              label="Contact person"
              name="contact_person"
              required
              placeholder="Full name"
              defaultValue={supplier?.contactPerson}
              error={errors.contact_person}
            />
            <TextField
              label="Phone number"
              name="phone"
              type="tel"
              inputMode="tel"
              required
              placeholder="077 123 4567"
              defaultValue={supplier?.phone}
              error={errors.phone}
            />
            <TextField
              label="Email address"
              name="email"
              type="email"
              placeholder="orders@supplier.lk"
              hint="Optional"
              defaultValue={supplier?.email}
              error={errors.email}
            />
            <TextField label="City" name="city" required placeholder="e.g. Colombo" defaultValue={supplier?.city} error={errors.city} />
            <TextField
              label="Business address"
              name="address"
              full
              placeholder="Street address (optional)"
              defaultValue={supplier?.address}
            />
          </FormSection>

          <FormSection title="Bank details" description="Optional. Used when you pay this supplier by bank transfer." columns={2}>
            <TextField
              label="Bank name"
              name="bank_name"
              placeholder="e.g. Bank of Ceylon"
              defaultValue={supplier?.bankName}
              error={errors.bank_name}
            />
            <TextField
              label="Bank account name"
              name="bank_account_name"
              placeholder="Name on the account"
              defaultValue={supplier?.bankAccountName}
            />
            <TextField
              label="Bank account number"
              name="bank_account_number"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 0071234521"
              defaultValue={supplier?.bankAccountNumber}
              error={errors.bank_account_number}
            />
          </FormSection>

        </form>
      }
      aside={
        <>
          <FormSection title="Tax & payment terms" columns={1}>
            <TextField
              label="Tax / registration number"
              name="tax_number"
              placeholder="e.g. PV 00123456"
              hint="Optional"
              defaultValue={supplier?.taxNumber}
            />
            <SelectField
              label="Payment terms"
              name="payment_terms"
              required
              placeholder="Select payment terms"
              options={PAYMENT_TERMS}
              defaultValue={supplier?.paymentTerms ?? ""}
              hint="“Net 30 days” = pay within 30 days of the purchase"
              error={errors.payment_terms}
            />
          </FormSection>

          {(docs.view || docs.add) && (
          <FormSection title="Attached documents" description="Business registration, price lists, agreements and similar files.">
            {docs.view && documents.length > 0 && (
              <ul className="col-span-full flex flex-col divide-y divide-line rounded-lg border border-line">
                {documents.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                    <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-medium">{d.name}</span>
                    <span className="whitespace-nowrap text-xs text-muted">
                      {formatFileSize(d.sizeKb)} · {formatDate(d.uploadedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {docs.add && (
              <FileUploadField
                label={documents.length > 0 ? "Add more documents" : "Upload documents"}
                accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx"
                multiple
                onFiles={(f) => {
                  setFiles(f);
                  setDirty(true);
                }}
              />
            )}
          </FormSection>
          )}

          <FormSection title="Notes">
            <TextAreaField
              label="Notes"
              name="notes"
              placeholder="Delivery days, discounts, who to call… (optional)"
              defaultValue={supplier?.notes}
            />
          </FormSection>

          <FormActions
            cancelHref={isEdit ? `/suppliers/${supplier.id}` : "/suppliers"}
            submitLabel={isEdit ? "Save changes" : "Save supplier"}
            submitting={saving}
          />
        </>
      }
    />
  );
}