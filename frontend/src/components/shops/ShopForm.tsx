"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, X } from "lucide-react";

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
import { WEEK_DAYS, nextShopId, type ShopRecord } from "@/lib/shops";
import { createShop, updateShop } from "@/lib/shops/actions";

const DAY_PRESETS = [
  { label: "Mon – Sat", days: WEEK_DAYS.slice(0, 6) },
  { label: "Weekdays", days: WEEK_DAYS.slice(0, 5) },
  { label: "Every day", days: WEEK_DAYS },
];

type FieldErrors = Record<string, string>;

interface ShopFormProps {
  shop?: ShopRecord;
  /** IDs already in use, so a new shop's ID can be previewed. */
  existingIds?: string[];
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

function validate(data: Record<string, string>, days: string[]): FieldErrors {
  const errors: FieldErrors = {};

  const phone = (data.phone ?? "").replace(/[\s-]/g, "");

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

export function ShopForm({ shop, existingIds = [] }: ShopFormProps) {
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
  const [documents, setDocuments] = useState<File[]>([]);
  const [shopName, setShopName] = useState(shop?.name ?? "");

  // New shop: SHP-<first 3 letters of the name>-<next number>. Existing shops keep their ID.
  const shopId =
    shop?.id ??
    (shopName.trim() ? nextShopId(shopName, existingIds) : "Enter the shop name");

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

    const found = validate(data, days);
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
        name: data.name ?? "",
        manager: data.manager ?? "",
        phone: data.phone ?? "",
        email: data.email ?? "",
        address: data.address ?? "",
        openingTime: data.opening_time ?? "",
        closingTime: data.closing_time ?? "",
        workingDays: WEEK_DAYS.filter((d) => days.includes(d)),
        openingDate: data.opening_date ?? "",
        status: data.status === "Inactive" ? ("Inactive" as const) : ("Active" as const),
        notes: data.notes ?? "",
        // Django: send the files themselves as multipart/form-data
        documentNames: documents.map((f) => f.name),
      };

      const result = isEdit ? await updateShop(shop.id, input) : await createShop(input);
      if (!result.ok) {
        setSaveError(result.error);
        setSaving(false);
        return;
      }

      setDirty(false);
      router.push(`/shops/${result.id}`);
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
      className="flex flex-col gap-5"
    >
      {errorCount > 0 && (
        <Alert tone="danger">
          Please fix {errorCount} marked field(s) before saving.
        </Alert>
      )}

      {saveError && <Alert tone="danger">{saveError}</Alert>}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-5">
          {/* 01 - SHOP INFORMATION */}
          <FormSection
            title="Shop Information"
            description="Basic business and branch information."
            columns={2}
          >
            <TextField
              label="Shop ID"
              name="shop_id"
              value={shopId}
              disabled
              hint={isEdit ? "Shop ID can't be changed" : "Made from the shop name, e.g. SHP-KAN-001"}
            />

            <TextField
              label="Business / Shop Name"
              name="name"
              required
              placeholder="e.g. Kandy City Mart"
              defaultValue={shop?.name}
              onInput={(e) => setShopName(e.currentTarget.value)}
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

            <TextField
              label="Address"
              name="address"
              full
              placeholder="Enter street address"
              defaultValue={shop?.address}
            />
          </FormSection>

          {/* DOCUMENTS */}
          <FormSection
            title="Documents"
            description="Business registration, lease agreement, trade licence and similar files."
          >
            {documents.length > 0 && (
              <ul className="col-span-full flex flex-col divide-y divide-line rounded-lg border border-line">
                {documents.map((file, i) => (
                  <li
                    key={`${file.name}-${file.size}-${file.lastModified}`}
                    className="flex items-center gap-3 px-3 py-2.5 text-sm"
                  >
                    <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
                    <span className="whitespace-nowrap text-xs text-muted">
                      {formatSize(file.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDocuments((prev) => prev.filter((_, j) => j !== i));
                        setDirty(true);
                      }}
                      className="rounded-md p-1 text-muted hover:bg-red-50 hover:text-red-700"
                      aria-label={`Remove ${file.name}`}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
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
                  ...files.filter(
                    (f) =>
                      !prev.some(
                        (p) =>
                          p.name === f.name &&
                          p.size === f.size &&
                          p.lastModified === f.lastModified
                      )
                  ),
                ]);
                setDirty(true);
              }}
            />
          </FormSection>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-5">
          {/* 03 - OPERATING DETAILS */}
          <FormSection
            title="Operating Details"
            description="Configure the shop's opening hours and working schedule."
            columns={2}
          >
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

            <TextField
              label="Shop Opening Date"
              name="opening_date"
              type="date"
              defaultValue={shop?.openingDate}
            />

            <SelectField
              label="Shop Status"
              name="status"
              defaultValue={shop?.status ?? "Active"}
              options={["Active", "Inactive"]}
              hint="Inactive shops are hidden from sales entry"
            />
          </FormSection>

          {/* 04 - ADDITIONAL INFORMATION */}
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

          <Alert>
            Staff can access this shop once they are assigned through Staff ›
            Branch Assignments.
          </Alert>
        </div>
      </div>

      <FormActions
        cancelHref={isEdit ? `/shops/${shop.id}` : "/shops"}
        submitLabel={isEdit ? "Save Changes" : "Save Shop"}
        submitting={saving}
      />
    </form>
  );
}