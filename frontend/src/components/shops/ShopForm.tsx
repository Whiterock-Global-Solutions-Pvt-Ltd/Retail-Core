"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, X } from "lucide-react";

import {
  Alert,
  CheckboxChips,
  FileUploadField,
  FormActions,
  FormSection,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components";

import { cn } from "@/lib/utils";
import {
  MAX_OTHER_PHONES,
  SHOP_DOCUMENT_TYPES,
  WEEK_DAYS,
  deliveryErrors,
  emptyDelivery,
  SHOP_ID_MAX,
  normalizeShopId,
  shopIdProblem,
  wasteErrors,
  type ShopDelivery,
  type ShopRecord,
  type ShopWaste,
} from "@/lib/shops";
import { ShopDeliveryFields } from "./ShopDeliveryFields";
import { ShopWasteFields } from "./ShopWasteFields";
import { ShopSupplierFields, supplierFieldName, type SupplierEntry } from "./ShopSupplierFields";
import { emptySupplier, newSupplierErrors, type NewSupplierInput } from "@/lib/suppliers";
import { ShopLicenceFields, licenceFieldName, type LicenceEntry } from "./ShopLicenceFields";
import { emptyLicence, newLicenceErrors, type NewLicenceInput } from "@/lib/property";
import { ShopWalletFields, walletFieldName, type WalletLoginEntry } from "./ShopWalletFields";
import { emptyWalletLogin, newWalletLoginErrors, type NewWalletLogin } from "@/lib/passwords";
import { useApp } from "@/components/providers/AppProvider";
import { createShop, updateShop } from "@/lib/shops/actions";
import { CURRENCIES, DEFAULT_CURRENCY } from "@/lib/currency";

const DAY_PRESETS = [
  { label: "Mon – Sat", days: WEEK_DAYS.slice(0, 6) },
  { label: "Weekdays", days: WEEK_DAYS.slice(0, 5) },
  { label: "Every day", days: WEEK_DAYS },
];

type FieldErrors = Record<string, string>;

/** Error keys that deliveryErrors() can return */
const DELIVERY_ERROR_KEYS = ["delivery_platforms", "delivery_other_name", "receive_to", "receiving_phone"];

interface ShopFormProps {
  shop?: ShopRecord;
  /** IDs already in use, so a typed shop ID can be checked before saving. */
  existingIds?: string[];
  /** Company names of existing suppliers (lower case), so a supplier added here isn't a duplicate. */
  existingSupplierCompanies?: string[];
  /** Run after a successful save instead of opening the shop's page (e.g. when the form is shown in a drawer). */
  onSaved?: (id: string) => void;
  /** Run on Cancel instead of navigating back. */
  onCancel?: () => void;
  /** Show the saved values with every field locked (the shop's details page). No buttons, no uploads. */
  readOnly?: boolean;
  /** Extra cards shown after the fields and before Cancel / Save (kept outside the locked fieldset). */
  footer?: ReactNode;
}

/** Errors for the suppliers added on the form, keyed by supplierFieldName(). Also catches the same company twice. */
function supplierErrors(suppliers: NewSupplierInput[], existingCompanies: string[]): FieldErrors {
  const errors: FieldErrors = {};
  const added: string[] = [];
  suppliers.forEach((s, i) => {
    const company = s.company.trim().toLowerCase();
    const found = newSupplierErrors(s, existingCompanies);
    if (!found.company && added.includes(company)) found.company = "This company is already added above.";
    for (const [field, message] of Object.entries(found)) {
      errors[supplierFieldName(i, field as keyof NewSupplierInput)] = message;
    }
    added.push(company);
  });
  return errors;
}

/** Errors for the licences added on the form, keyed by licenceFieldName(). */
function licenceErrors(licences: NewLicenceInput[]): FieldErrors {
  const errors: FieldErrors = {};
  licences.forEach((l, i) => {
    for (const [field, message] of Object.entries(newLicenceErrors(l))) {
      errors[licenceFieldName(i, field as keyof NewLicenceInput)] = message;
    }
  });
  return errors;
}

/** Errors for the wallet logins added on the form, keyed by walletFieldName(). Also catches the same name twice. */
function walletErrors(logins: NewWalletLogin[]): FieldErrors {
  const errors: FieldErrors = {};
  const names: string[] = [];
  logins.forEach((l, i) => {
    const found = newWalletLoginErrors(l);
    const key = l.name.trim().toLowerCase();
    if (!found.name && names.includes(key)) found.name = "This name is already used above.";
    names.push(key);
    for (const [field, message] of Object.entries(found)) {
      errors[walletFieldName(i, field as keyof NewWalletLogin)] = message;
    }
  });
  return errors;
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function sameDays(a: string[], b: string[]) {
  return a.length === b.length && a.every((d) => b.includes(d));
}

function withoutKey(errors: FieldErrors, key: string): FieldErrors {
  const copy = { ...errors };
  delete copy[key];
  return copy;
}

const digitsOf = (p: string) => p.replace(/[\s-]/g, "");

function validate(data: Record<string, string>, days: string[], otherPhones: string[]): FieldErrors {
  const errors: FieldErrors = {};

  const phone = digitsOf(data.phone ?? "");

  // Other numbers are optional: empty rows are ignored when saving
  const seen = new Set([phone]);
  otherPhones.forEach((raw, i) => {
    const p = digitsOf(raw);
    if (!p) return;
    if (!/^0\d{9}$/.test(p)) errors[`other_phone_${i}`] = "Enter 10 digits starting with 0.";
    else if (seen.has(p)) errors[`other_phone_${i}`] = "This number is already added.";
    seen.add(p);
  });

  if (data.postal_code?.trim() && !/^\d{5}$/.test(data.postal_code.trim())) {
    errors.postal_code = "Enter the 5-digit postal code, e.g. 20000.";
  }

  if (!data.name?.trim()) {
    errors.name = "Enter the shop or branch name.";
  }

  if (!data.manager?.trim()) {
    errors.manager = "Enter the branch manager's name.";
  }

  if (!/^0\d{9}$/.test(phone)) {
    errors.phone = "Enter 10 digits starting with 0.";
  }

  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!data.opening_time) {
    errors.opening_time = "Enter the opening time.";
  }

  if (!data.closing_time) {
    errors.closing_time = "Enter the closing time.";
  } else if (data.opening_time && data.closing_time <= data.opening_time) {
    errors.closing_time = "Closing time must be later than opening time.";
  }

  if (days.length === 0) {
    errors.working_days = "Select at least one working day.";
  }

  return errors;
}

export function ShopForm({ shop, existingIds = [], existingSupplierCompanies = [], onSaved, onCancel, readOnly = false, footer }: ShopFormProps) {
  const isEdit = shop !== undefined;

  const router = useRouter();

  const [days, setDays] = useState<string[]>(
    shop?.workingDays ?? WEEK_DAYS.slice(0, 6)
  );
  const [openingTime, setOpeningTime] = useState(
    shop?.openingTime ?? "08:00"
  );
  const [closingTime, setClosingTime] = useState(
    shop?.closingTime ?? "21:00"
  );

  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  // Newly chosen files, each with the document type picked from the dropdown ("" = not chosen yet)
  const [documents, setDocuments] = useState<{ file: File; type: string }[]>([]);
  // Each row has a stable key so removing one doesn't shuffle the others
  const [otherPhones, setOtherPhones] = useState(() =>
    (shop?.otherPhones ?? []).map((value, i) => ({ key: i, value }))
  );
  const [nextPhoneKey, setNextPhoneKey] = useState(shop?.otherPhones?.length ?? 0);
  const [delivery, setDelivery] = useState<ShopDelivery>(() => shop?.delivery ?? emptyDelivery());
  const [waste, setWaste] = useState<ShopWaste>(() => shop?.waste ?? { method: "" });
  // Suppliers added with a new shop (Add shop only)
  const [suppliers, setSuppliers] = useState<SupplierEntry[]>([]);
  const [nextSupplierKey, setNextSupplierKey] = useState(0);

  function addSupplier() {
    setSuppliers((prev) => [...prev, { ...emptySupplier(), key: nextSupplierKey }]);
    setNextSupplierKey((k) => k + 1);
    setDirty(true);
  }

  function removeSupplier(key: number) {
    setSuppliers((prev) => prev.filter((s) => s.key !== key));
    // Row positions change, so drop the old supplier errors
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("supplier_"))));
    setDirty(true);
  }

  // Licences added with a new shop (Add shop only)
  const [licences, setLicences] = useState<LicenceEntry[]>([]);
  const [nextLicenceKey, setNextLicenceKey] = useState(0);

  function addLicence() {
    setLicences((prev) => [...prev, { ...emptyLicence(), key: nextLicenceKey }]);
    setNextLicenceKey((k) => k + 1);
    setDirty(true);
  }

  function removeLicence(key: number) {
    setLicences((prev) => prev.filter((l) => l.key !== key));
    // Row positions change, so drop the old licence errors
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("licence_"))));
    setDirty(true);
  }

  // Password wallet logins added with a new shop (Add shop only, and only for users who may add logins)
  // The Suppliers, Licences and Password wallet cards create records in other modules,
  // so each shows only to users who may add there (Users & Roles).
  const { access } = useApp();
  const canAddSuppliers = access("suppliers.list").add;
  const canAddLicences = access("property.licences").add;
  const canAddLogins = access("passwords").add;
  const canAddDocs = access("shops.documents").add;
  const [walletLogins, setWalletLogins] = useState<WalletLoginEntry[]>([]);
  const [nextWalletKey, setNextWalletKey] = useState(0);

  function addWalletLogin() {
    setWalletLogins((prev) => [...prev, { ...emptyWalletLogin(), key: nextWalletKey }]);
    setNextWalletKey((k) => k + 1);
    setDirty(true);
  }

  function removeWalletLogin(key: number) {
    setWalletLogins((prev) => prev.filter((l) => l.key !== key));
    // Row positions change, so drop the old login errors
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("wallet_"))));
    setDirty(true);
  }

  function changeDelivery(next: ShopDelivery) {
    setDelivery(next);
    setDirty(true);
    // Drop delivery errors that are fixed now (the platform chips have no field name to clear by)
    const still = deliveryErrors(next);
    setErrors((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([k]) => !DELIVERY_ERROR_KEYS.includes(k) || still[k]))
    );
  }

  function changeWaste(next: ShopWaste) {
    setWaste(next);
    setDirty(true);
    // Drop waste errors that are fixed now
    const still = wasteErrors(next);
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("waste_") || still[k])));
  }

  function addPhone() {
    setOtherPhones((prev) => [...prev, { key: nextPhoneKey, value: "" }]);
    setNextPhoneKey((k) => k + 1);
    setDirty(true);
  }

  function removePhone(key: number) {
    setOtherPhones((prev) => prev.filter((p) => p.key !== key));
    // Row positions change, so drop the old row errors
    setErrors((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("other_phone_")))
    );
    setDirty(true);
  }

  useEffect(() => {
    if (!dirty) return;

    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function changeDays(next: string[]) {
    setDays(next);
    setDirty(true);
    setErrors((prev) => withoutKey(prev, "working_days"));
  }

  function clearError(name: string) {
    if (errors[name]) {
      setErrors((prev) => withoutKey(prev, name));
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<
      string,
      string
    >;

    const phoneValues = otherPhones.map((p) => p.value);
    // New shops: the typed ID must be valid and not used yet (shop_id first, so it gets the focus)
    const idError = isEdit ? null : shopIdProblem(normalizeShopId(data.shop_id ?? ""), existingIds);
    const found: FieldErrors = {
      ...(idError ? { shop_id: idError } : {}),
      ...validate(data, days, phoneValues),
      ...deliveryErrors(delivery),
      ...wasteErrors(waste),
      ...supplierErrors(suppliers, existingSupplierCompanies),
      ...licenceErrors(licences),
      ...walletErrors(walletLogins),
    };
    documents.forEach((d, i) => {
      if (!d.type) found[`document_type_${i}`] = "Choose the document type.";
    });
    setErrors(found);

    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setSaving(true);
    setSaveError("");

    try {
      const input = {
        id: isEdit ? shop.id : normalizeShopId(data.shop_id ?? ""),
        name: data.name ?? "",
        manager: data.manager ?? "",
        phone: data.phone ?? "",
        otherPhones: phoneValues.filter((p) => p.trim()),
        email: data.email ?? "",
        address: data.address ?? "",
        postalCode: data.postal_code ?? "",
        openingTime: data.opening_time ?? "",
        closingTime: data.closing_time ?? "",
        workingDays: WEEK_DAYS.filter((d) => days.includes(d)),
        openingDate: data.opening_date ?? "",
        status: data.status === "Inactive" ? ("Inactive" as const) : ("Active" as const),
        currency: data.currency || DEFAULT_CURRENCY,
        notes: data.notes ?? "",
        delivery,
        waste,
        // Django: send the files themselves as multipart/form-data
        documents: documents.map((d) => ({ name: d.file.name, type: d.type })),
        // The row key is only for React; the server ignores it
        suppliers,
        licences,
        walletLogins,
      };

      const result = isEdit ? await updateShop(shop.id, input) : await createShop(input);
      if (!result.ok) {
        setSaveError(result.error);
        setSaving(false);
        return;
      }

      setDirty(false);
      if (onSaved) {
        setSaving(false);
        onSaved(result.id);
      } else {
        router.push(`/shops/${result.id}`);
      }
      router.refresh();
    } catch {
      setSaveError(
        "The shop could not be saved. Check your connection and try again."
      );
      setSaving(false);
    }
  }

  const errorCount = Object.keys(errors).length;

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      onChange={(e) => {
        setDirty(true);
        clearError((e.target as EventTarget & { name?: string }).name ?? "");
      }}
      // form-compact (globals.css): shorter inputs and tighter cards, so the long form needs less scrolling
      className="form-compact flex flex-col gap-4"
    >
      {errorCount > 0 && (
        <Alert tone="danger">
          Please fix {errorCount} marked field(s) before saving.
        </Alert>
      )}

      {saveError && <Alert tone="danger">{saveError}</Alert>}

      {/* Read-only: a disabled fieldset locks every field and button inside it in one go */}
      <fieldset
        disabled={readOnly}
        className={cn(
          "m-0 flex min-w-0 flex-col gap-4 border-0 p-0",
          // Locked fields still read as normal text, not greyed out
          readOnly && "[&_:is(input,select,textarea):disabled]:bg-surface [&_:is(input,select,textarea):disabled]:text-ink [&_:is(input,select,textarea):disabled]:opacity-100",
        )}
      >
      {/* Both columns are the same height; the last card in each grows so they end level */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-4">
          {/* 01 - SHOP INFORMATION */}
          <FormSection
            title="Shop Information"
            description="Basic business and branch information."
            columns={2}
          >
            {isEdit ? (
              <TextField label="Shop ID" name="shop_id_locked" value={shop.id} disabled hint="Shop ID can't be changed" />
            ) : (
              <TextField
                label="Shop ID"
                name="shop_id"
                required
                maxLength={SHOP_ID_MAX}
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="e.g. SHP-KAN-001"
                // Shown and saved in capitals
                onInput={(e) => {
                  const el = e.currentTarget;
                  const caret = el.selectionStart;
                  el.value = el.value.toUpperCase();
                  if (caret !== null) el.setSelectionRange(caret, caret);
                }}
                hint="Letters, numbers and hyphens. Can't be changed after saving"
                error={errors.shop_id}
              />
            )}

            <TextField
              label="Business / Shop Name"
              name="name"
              required
              placeholder="e.g. Kandy City Mart"
              defaultValue={shop?.name}
              error={errors.name}
            />

            <TextField
              label="Branch Manager"
              name="manager"
              required
              placeholder="Enter manager's full name"
              defaultValue={shop?.manager}
              error={errors.manager}
            />

            <SelectField
              label="Shop Status"
              name="status"
              defaultValue={shop?.status ?? "Active"}
              options={["Active", "Inactive"]}
              hint="Inactive shops are hidden from sales entry"
            />

            <SelectField
              label="Currency"
              name="currency"
              required
              defaultValue={shop?.currency ?? DEFAULT_CURRENCY}
              options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))}
              hint="Daily reports for this shop show money in this currency"
            />
          </FormSection>

          {/* 02 - CONTACT AND LOCATION */}
          <FormSection
            title="Contact & Location"
            description="Shop contact details and physical address."
            columns={2}
          >
            <TextField
              label="Contact Number"
              name="phone"
              type="tel"
              inputMode="tel"
              required
              placeholder="077 123 4567"
              defaultValue={shop?.phone}
              error={errors.phone}
            />

            <TextField
              label="Email Address"
              name="email"
              type="email"
              placeholder="branch@business.lk"
              defaultValue={shop?.email}
              error={errors.email}
            />

            {otherPhones.map((p, i) => (
              <div key={p.key} className="flex min-w-0 items-start gap-2">
                <div className="min-w-0 flex-1">
                  <TextField
                    label={`Other number ${i + 1}`}
                    name={`other_phone_${i}`}
                    type="tel"
                    inputMode="tel"
                    placeholder="011 234 5678"
                    value={p.value}
                    onChange={(e) => {
                      const value = e.target.value;
                      setOtherPhones((prev) => prev.map((x) => (x.key === p.key ? { ...x, value } : x)));
                    }}
                    error={errors[`other_phone_${i}`]}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removePhone(p.key)}
                  aria-label={`Remove other number ${i + 1}`}
                  className="mt-[26px] flex size-9 shrink-0 items-center justify-center rounded-lg border border-line-strong text-muted hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}

            {otherPhones.length < MAX_OTHER_PHONES && (
              <div className="col-span-full -mt-1">
                <button
                  type="button"
                  onClick={addPhone}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Add another number
                </button>
              </div>
            )}

            {/* Street address and postal code share one row */}
            <div className="col-span-full grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px]">
              <TextField
                label="Address"
                name="address"
                placeholder="Enter street address"
                defaultValue={shop?.address}
              />

              <TextField
                label="Postal Code"
                name="postal_code"
                inputMode="numeric"
                maxLength={5}
                placeholder="e.g. 20000"
                defaultValue={shop?.postalCode}
                error={errors.postal_code}
              />
            </div>
          </FormSection>

          {/* 03 - OPERATING DETAILS (grows so both columns end level) */}
          <FormSection
            title="Operating Details"
            description="Configure the shop's opening hours and working schedule."
            columns={1}
            fill
          >
            {/* Opening date + hours on one row when the card is wide enough (container query, not screen size) */}
            <div className="@container">
              <div className="grid gap-3 @sm:grid-cols-2 @xl:grid-cols-3">
                <TextField
                  label="Opening Time"
                  name="opening_time"
                  type="time"
                  required
                  value={openingTime}
                  onChange={(e) => setOpeningTime(e.target.value)}
                  error={errors.opening_time}
                />

                <TextField
                  label="Closing Time"
                  name="closing_time"
                  type="time"
                  required
                  value={closingTime}
                  onChange={(e) => setClosingTime(e.target.value)}
                  error={errors.closing_time}
                />

                <TextField
                  label="Shop Opening Date"
                  name="opening_date"
                  type="date"
                  defaultValue={shop?.openingDate}
                />
              </div>
            </div>

            <div className="col-span-full flex flex-col gap-3">
              <CheckboxChips
                label="Working Days"
                options={WEEK_DAYS}
                value={days}
                onChange={changeDays}
              />

              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-muted">Quick select:</span>

                {DAY_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => changeDays(preset.days)}
                    className={cn(
                      "h-8 rounded-full border px-3 transition-colors",
                      sameDays(days, preset.days)
                        ? "border-brand bg-brand text-white"
                        : "border-line-strong bg-surface text-ink-2 hover:border-brand hover:text-brand"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {errors.working_days && (
                <p className="text-xs text-red-700">{errors.working_days}</p>
              )}
            </div>
          </FormSection>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-4">

          {/* 04 - DELIVERY */}
          <ShopDeliveryFields value={delivery} onChange={changeDelivery} errors={errors} />

          {/* 05 - WASTE MANAGEMENT (grows so both columns end level) */}
          <ShopWasteFields value={waste} onChange={changeWaste} errors={errors} fill />
        </div>
      </div>

      {/* SUPPLIERS: full width, Add shop only (existing shops manage suppliers from Suppliers) */}
      {!isEdit && canAddSuppliers && (
        <ShopSupplierFields
          value={suppliers}
          onChange={(next) => {
            setSuppliers(next);
            setDirty(true);
          }}
          onAdd={addSupplier}
          onRemove={removeSupplier}
          errors={errors}
        />
      )}

      {/* LICENCES: full width, Add shop only (existing shops manage licences from Property › Licences) */}
      {!isEdit && canAddLicences && (
        <ShopLicenceFields
          value={licences}
          onChange={(next) => {
            setLicences(next);
            setDirty(true);
            // Files and selects don't fire the form's change handler with a matching name, so clear fixed errors here
            const still = licenceErrors(next);
            setErrors((prev) =>
              Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("licence_") || still[k]))
            );
          }}
          onAdd={addLicence}
          onRemove={removeLicence}
          errors={errors}
        />
      )}

      {/* PASSWORD WALLET: full width, Add shop only (existing shops manage logins from the Password Wallet) */}
      {!isEdit && canAddLogins && (
        <ShopWalletFields
          value={walletLogins}
          onChange={(next) => {
            setWalletLogins(next);
            setDirty(true);
            // Selects and the password box don't always match the form's change handler, so clear fixed errors here
            const still = walletErrors(next);
            setErrors((prev) =>
              Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("wallet_") || still[k]))
            );
          }}
          onAdd={addWalletLogin}
          onRemove={removeWalletLogin}
          errors={errors}
        />
      )}

      {/* DOCUMENTS + ADDITIONAL INFORMATION: side by side from lg up, notes last */}
      <div className={cn("grid gap-4", canAddDocs && !readOnly && "lg:grid-cols-2")}>
        {/* Uploading needs Shop Management › Shop documents: Add (saved documents are on the shop's page) */}
        {canAddDocs && !readOnly && (
        <FormSection
          title="Documents"
          description="Registration, lease, trade licence and similar files."
          columns={1}
        >
          {documents.length > 0 && (
            <ul className="m-0 grid list-none gap-2 p-0">
              {documents.map(({ file, type }, i) => {
                const typeError = errors[`document_type_${i}`];
                return (
                  <li
                    key={`${file.name}-${file.size}-${file.lastModified}`}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-line px-3 py-2.5 text-sm"
                  >
                    <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium" title={file.name}>
                        {file.name}
                      </span>
                      <span className="block text-xs text-muted">{formatSize(file.size)}</span>
                    </span>
                    <span className="flex w-full flex-col gap-1 sm:w-52">
                      <select
                        name={`document_type_${i}`}
                        aria-label={`Document type for ${file.name}`}
                        aria-invalid={typeError ? true : undefined}
                        value={type}
                        onChange={(e) => {
                          const value = e.target.value;
                          setDocuments((prev) => prev.map((d, j) => (j === i ? { ...d, type: value } : d)));
                        }}
                        className={cn(
                          "h-10 w-full rounded-lg border bg-surface px-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20",
                          type ? "text-ink" : "text-muted",
                          typeError ? "border-red-400" : "border-line-strong"
                        )}
                      >
                        <option value="">Choose document type</option>
                        {SHOP_DOCUMENT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      {typeError && <span className="text-xs text-red-700">{typeError}</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDocuments((prev) => prev.filter((_, j) => j !== i));
                        // Row positions change, so drop the old row errors
                        setErrors((prev) =>
                          Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("document_type_")))
                        );
                        setDirty(true);
                      }}
                      className="rounded-md p-1 text-muted hover:bg-red-50 hover:text-red-700"
                      aria-label={`Remove ${file.name}`}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <FileUploadField
            label={documents.length > 0 ? "Add more documents" : "Upload documents"}
            accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx"
            multiple
            showNames={false}
            hint="Select one or more files · PDF, image, Word or Excel · up to 10 MB each"
            onFiles={(files) => {
              setDocuments((prev) => [
                ...prev,
                ...files
                  .filter(
                    (f) =>
                      !prev.some(
                        ({ file: p }) =>
                          p.name === f.name &&
                          p.size === f.size &&
                          p.lastModified === f.lastModified
                      )
                  )
                  .map((file) => ({ file, type: "" })),
              ]);
              setDirty(true);
            }}
          />
        </FormSection>
        )}

        <FormSection
          title="Additional Information"
          description="Optional notes about this branch."
        >
          <TextAreaField
            label="Notes"
            name="notes"
            placeholder="Enter any additional information about this shop..."
            rows={3}
            defaultValue={shop?.notes}
          />
        </FormSection>
      </div>

      </fieldset>

      {footer}

      {!readOnly && (
      <FormActions
        cancelHref={isEdit ? `/shops/${shop.id}` : "/shops"}
        onCancel={onCancel}
        submitLabel={isEdit ? "Save Changes" : "Save Shop"}
        submitting={saving}
      />
      )}
    </form>
  );
}
