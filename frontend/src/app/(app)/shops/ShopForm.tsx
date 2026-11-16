"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  CheckboxChips,
  FormActions,
  FormSection,
  KeyValueList,
  SelectField,
  TextAreaField,
  TextField,
  TwoColumn,
  useApp,
} from "@/components";
import { cn, formatDate } from "@/lib/utils";
import { WEEK_DAYS, formatDays, formatTime, type ShopRecord } from "@/lib/shops";
import { mockShopRecords } from "@/lib/mock-data";

const DAY_PRESETS = [
  { label: "Mon – Sat", days: WEEK_DAYS.slice(0, 6) },
  { label: "Weekdays", days: WEEK_DAYS.slice(0, 5) },
  { label: "Every day", days: WEEK_DAYS },
];

function sameDays(a: string[], b: string[]) {
  return a.length === b.length && a.every((d) => b.includes(d));
}

/** Field name → error message. An empty object means the form is valid. */
type FieldErrors = Record<string, string>;

/** Copy of `errors` without one key. */
function withoutKey(errors: FieldErrors, key: string): FieldErrors {
  const copy = { ...errors };
  delete copy[key];
  return copy;
}

function validate(data: Record<string, string>, days: string[], currentId?: string): FieldErrors {
  const errors: FieldErrors = {};
  const code = (data.code ?? "").trim().toUpperCase();
  const phone = (data.phone ?? "").replace(/[\s-]/g, "");

  if (!data.business) errors.business = "Select the business this shop belongs to.";
  if (!data.name?.trim()) errors.name = "Enter the shop or branch name.";

  if (!code) {
    errors.code = "Enter a shop code, e.g. SM-003.";
  } else if (!/^[A-Z0-9-]{2,12}$/.test(code)) {
    errors.code = "Use 2–12 letters, numbers or dashes, e.g. SM-003.";
  } else if (mockShopRecords.some((s) => s.code === code && s.id !== currentId)) {
    // TODO: the API should also reject duplicate codes
    errors.code = `${code} is already used by another shop.`;
  }

  if (!data.manager?.trim()) errors.manager = "Enter the branch manager's name.";
  if (!/^0\d{9}$/.test(phone)) errors.phone = "Enter 10 digits starting with 0, e.g. 077 123 4567.";
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) errors.email = "Enter a valid email address.";
  if (!data.city?.trim()) errors.city = "Enter the city.";

  if (!data.opening_time) errors.opening_time = "Enter the opening time.";
  if (!data.closing_time) errors.closing_time = "Enter the closing time.";
  else if (data.opening_time && data.closing_time <= data.opening_time) {
    errors.closing_time = "Closing time must be later than opening time.";
  }

  if (days.length === 0) errors.working_days = "Select at least one working day.";
  return errors;
}

interface ShopFormProps {
  /** Pass a shop to edit it. Leave it out to create a new shop. */
  shop?: ShopRecord;
}

/** One form for both "Add new shop" and "Edit shop". */
export function ShopForm({ shop }: ShopFormProps) {
  const isEdit = shop !== undefined;
  const router = useRouter();
  const { businesses, user } = useApp();

  const [days, setDays] = useState<string[]>(shop?.workingDays ?? WEEK_DAYS.slice(0, 6));
  const [openingTime, setOpeningTime] = useState(shop?.openingTime ?? "08:00");
  const [closingTime, setClosingTime] = useState(shop?.closingTime ?? "21:00");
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

  function changeDays(next: string[]) {
    setDays(next);
    setDirty(true);
    setErrors((prev) => withoutKey(prev, "working_days"));
  }

  /** Clear a field's error as soon as the user edits it. */
  function clearError(name: string) {
    if (errors[name]) setErrors((prev) => withoutKey(prev, name));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;

    const found = validate(data, days, shop?.id);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      // Jump to the first field with a problem
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      const payload = {
        ...data,
        code: data.code.trim().toUpperCase(),
        phone: data.phone.trim(),
        working_days: WEEK_DAYS.filter((d) => days.includes(d)),
      };
      // TODO: replace with the real API call, e.g.
      // const res = await fetch(`${API_URL}/shops/${isEdit ? `${shop.id}/` : ""}`, {
      //   method: isEdit ? "PUT" : "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify(payload),
      // });
      // if (!res.ok) throw new Error();
      console.log(isEdit ? "Update shop" : "Create shop", payload);

      setDirty(false);
      router.push(isEdit ? `/shops/${shop.id}` : "/shops");
      router.refresh();
    } catch {
      setSaveError("The shop could not be saved. Check your connection and try again.");
      setSaving(false);
    }
  }

  const errorCount = Object.keys(errors).length;
  const hoursText =
    closingTime > openingTime ? `${formatTime(openingTime)} – ${formatTime(closingTime)}` : "Check the times";

  return (
    <TwoColumn
      main={
        <form
          noValidate
          onSubmit={handleSubmit}
          onChange={(e) => {
            setDirty(true);
            // e.target is the input that changed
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

          <FormSection title="Shop details" columns={2}>
            <SelectField
              label="Business"
              name="business"
              required
              placeholder="Select business"
              defaultValue={shop?.businessId ?? ""}
              options={businesses.map((b) => ({ value: b.id, label: b.name }))}
              error={errors.business}
            />
            <TextField
              label="Shop / branch name"
              name="name"
              required
              placeholder="e.g. Matara Branch"
              defaultValue={shop?.name}
              error={errors.name}
            />
            <TextField
              label="Shop code"
              name="code"
              required
              placeholder="e.g. SM-003"
              maxLength={12}
              autoComplete="off"
              defaultValue={shop?.code}
              hint="Short unique code printed on reports"
              error={errors.code}
              onInput={(e) => {
                e.currentTarget.value = e.currentTarget.value.toUpperCase();
              }}
            />
            <SelectField
              label="Shop status"
              name="status"
              defaultValue={shop?.status ?? "Active"}
              options={["Active", "Inactive"]}
              hint="Inactive shops are hidden from sales entry"
            />
          </FormSection>

          <FormSection title="Contact & location" columns={2}>
            <TextField
              label="Branch manager"
              name="manager"
              required
              placeholder="Full name"
              defaultValue={shop?.manager}
              error={errors.manager}
            />
            <TextField
              label="Contact number"
              name="phone"
              type="tel"
              inputMode="tel"
              required
              placeholder="077 123 4567"
              defaultValue={shop?.phone}
              error={errors.phone}
            />
            <TextField
              label="Email address"
              name="email"
              type="email"
              placeholder="branch@business.lk"
              hint="Optional"
              defaultValue={shop?.email}
              error={errors.email}
            />
            <TextField label="City" name="city" required placeholder="e.g. Kandy" defaultValue={shop?.city} error={errors.city} />
            <TextField label="Address" name="address" full placeholder="Street address (optional)" defaultValue={shop?.address} />
            <TextField label="Shop opening date" name="opening_date" type="date" defaultValue={shop?.openingDate} />
          </FormSection>

          <FormSection title="Opening hours" description="When customers can visit this branch." columns={2}>
            <TextField
              label="Opening time"
              name="opening_time"
              type="time"
              required
              value={openingTime}
              onChange={(e) => setOpeningTime(e.target.value)}
              error={errors.opening_time}
            />
            <TextField
              label="Closing time"
              name="closing_time"
              type="time"
              required
              value={closingTime}
              onChange={(e) => setClosingTime(e.target.value)}
              error={errors.closing_time}
            />
            <div className="col-span-full flex flex-col gap-3">
              <CheckboxChips label="Working days" options={WEEK_DAYS} value={days} onChange={changeDays} />
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-muted">Quick select:</span>
                {DAY_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => changeDays(p.days)}
                    className={cn(
                      "h-8 rounded-full border px-3 transition-colors",
                      sameDays(days, p.days)
                        ? "border-brand bg-brand text-white"
                        : "border-line-strong bg-surface text-ink-2 hover:border-brand hover:text-brand",
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {errors.working_days && <p className="text-xs text-red-700">{errors.working_days}</p>}
            </div>
          </FormSection>

          <FormSection title="Notes">
            <TextAreaField
              label="Notes"
              name="notes"
              placeholder="Anything staff should know about this branch (optional)"
              defaultValue={shop?.notes}
            />
          </FormSection>

          <FormActions
            cancelHref={isEdit ? `/shops/${shop.id}` : "/shops"}
            submitLabel={isEdit ? "Save changes" : "Save shop"}
            submitting={saving}
          />
        </form>
      }
      aside={
        <>
          <KeyValueList
            title="Opening hours summary"
            items={[
              { label: "Hours", value: hoursText },
              { label: "Working days", value: formatDays(days) },
            ]}
          />
          <KeyValueList
            title="Record info"
            items={[
              { label: "Shop ID", value: shop?.id ?? "Generated on save" },
              { label: "Created date", value: shop ? formatDate(shop.createdAt) : "On save" },
              { label: "Created by", value: shop?.createdBy ?? user.fullName },
            ]}
          />
          <Alert>Staff only see this shop once they are assigned to it in Staff › Branch assignments.</Alert>
        </>
      }
    />
  );
}