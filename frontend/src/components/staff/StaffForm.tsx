"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, FileText, X } from "lucide-react";
import {
  Alert,
  Badge,
  CalculatedField,
  CheckboxChips,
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
import { useToday } from "@/lib/utils/use-today";
import {
  EMPLOYMENT_TYPES,
  JOB_POSITIONS,
  PAY_FREQUENCIES,
  STAFF_RULES,
  WORK_DAYS,
  ageOn,
  hourlyRateFrom,
  isValidNicOrPassport,
  wageLabel,
  type EmploymentEventType,
  type PayFrequency,
  type StaffDocument,
  type StaffMember,
} from "@/lib/staff";
import { StaffAvatar } from "./StaffAvatar";

type FieldErrors = Record<string, string>;

function withoutKey(errors: FieldErrors, key: string): FieldErrors {
  const copy = { ...errors };
  delete copy[key];
  return copy;
}

const PHONE = /^0\d{9}$/;
const cleanPhone = (v: string) => v.replace(/[\s-]/g, "");

interface StaffFormProps {
  /** Pass an employee to edit them. Leave out to add a new one. */
  member?: StaffMember;
  documents?: StaffDocument[];
  /** Everyone else, to keep share codes and NIC numbers unique */
  existing: { id: string; shareCode: string; nic: string }[];
  /** Suggested share code for a new employee */
  nextCode: string;
}

/** One form for both "Add employee" and "Edit employee". */
export function StaffForm({ member, documents = [], existing, nextCode }: StaffFormProps) {
  const isEdit = member !== undefined;
  const router = useRouter();
  const today = useToday();
  const { user, businesses, shops, businessId: topBusiness, shopId: topShop, access } = useApp();
  // Staff › Staff documents (Users & Roles): see the saved ones / upload more
  const docs = access("staff.documents");

  const [businessId, setBusinessId] = useState(member?.businessId ?? (topBusiness !== "all" ? topBusiness : ""));
  const [shopId, setShopId] = useState(member?.shopId ?? (topShop !== "all" ? topShop : ""));
  const [payFrequency, setPayFrequency] = useState<PayFrequency>(member?.payFrequency ?? "Monthly");
  const [wageAmount, setWageAmount] = useState(member ? String(member.wageAmount) : "");
  const [workDays, setWorkDays] = useState<number[]>(member?.workDays ?? [1, 2, 3, 4, 5, 6]);
  const [leavingDate, setLeavingDate] = useState(member?.leavingDate ?? "");
  const [status, setStatus] = useState(member?.status ?? "Active");
  const [photoUrl, setPhotoUrl] = useState(member?.photoUrl);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const shopOptions = shops.filter((s) => s.businessId === businessId);
  const amount = Number(wageAmount);
  const hourly = amount > 0 ? hourlyRateFrom(amount, payFrequency) : 0;
  const others = existing.filter((x) => x.id !== member?.id);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function clearError(name: string) {
    if (errors[name]) setErrors((prev) => withoutKey(prev, name));
  }

  function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, photo: "Photo must be smaller than 2 MB." }));
      return;
    }
    setPhotoUrl(URL.createObjectURL(file)); // preview only; upload with the form later
    setErrors((prev) => withoutKey(prev, "photo"));
  }

  function validate(data: Record<string, string>): FieldErrors {
    const found: FieldErrors = {};
    const code = (data.share_code ?? "").trim().toUpperCase();
    const nic = (data.nic ?? "").trim().toUpperCase();

    if (!data.full_name?.trim() || data.full_name.trim().length < 3) found.full_name = "Enter the employee's full name.";
    // Rule: every employee must have a unique share code
    if (!/^[A-Z0-9-]{4,12}$/.test(code)) found.share_code = "Use 4–12 letters, numbers or dashes, e.g. SC-1012.";
    else if (others.some((x) => x.shareCode.toUpperCase() === code)) found.share_code = `${code} is already used by another employee.`;
    if (!isValidNicOrPassport(nic)) found.nic = "Enter a valid NIC (123456789V or 200012345678) or passport number (N1234567).";
    else if (others.some((x) => x.nic.toUpperCase() === nic)) found.nic = "Another employee already has this NIC / passport number.";
    if (!data.dob) found.dob = "Enter the date of birth.";
    else if (today && ageOn(data.dob, today) < STAFF_RULES.minimumAge) found.dob = `Employees must be at least ${STAFF_RULES.minimumAge} years old.`;
    if (!PHONE.test(cleanPhone(data.phone ?? ""))) found.phone = "Enter 10 digits starting with 0, e.g. 077 123 4567.";
    if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) found.email = "Enter a valid email address.";
    if (!data.address?.trim()) found.address = "Enter the residential address.";
    if (!data.emergency_name?.trim()) found.emergency_name = "Enter an emergency contact.";
    if (!PHONE.test(cleanPhone(data.emergency_phone ?? ""))) found.emergency_phone = "Enter 10 digits starting with 0.";
    else if (cleanPhone(data.emergency_phone) === cleanPhone(data.phone ?? "")) found.emergency_phone = "Use a different number from the employee's own phone.";

    if (!data.position?.trim()) found.position = "Enter the job position.";
    if (!businessId) found.business = "Select the business.";
    if (!shopId) found.shop = "Select the shop.";
    if (!data.employment_type) found.employment_type = "Select the employment type.";
    if (!data.joining_date) found.joining_date = "Enter the joining date.";
    if (leavingDate && data.joining_date && leavingDate < data.joining_date) found.leaving_date = "Leaving date can't be before the joining date.";
    if (status === "Inactive" && !leavingDate) found.leaving_date = "Enter the leaving date for an inactive employee.";
    if (!(amount > 0)) found.wage = "Enter the basic salary or wage rate.";
    if (workDays.length === 0) found.work_days = "Select at least one working day.";
    if (data.shift_start && data.shift_end && data.shift_start === data.shift_end) found.shift_end = "Shift end must be different from the start.";
    return found;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data: Record<string, string> = {};
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string") data[key] = value.trim();
    });

    const found = validate(data);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? id;
      const newWage = wageLabel(amount, payFrequency);

      // Changes that go into Employment history
      const events: { type: EmploymentEventType; from?: string; to?: string }[] = [];
      if (member) {
        if (member.role !== data.position) events.push({ type: "Promotion", from: member.role, to: data.position });
        if (member.shopId !== shopId) events.push({ type: "Transfer", from: shopName(member.shopId), to: shopName(shopId) });
        const oldWage = wageLabel(member.wageAmount, member.payFrequency);
        if (oldWage !== newWage) events.push({ type: "Pay change", from: oldWage, to: newWage });
        if (member.employmentType !== data.employment_type) events.push({ type: "Contract change", from: member.employmentType, to: data.employment_type });
        if (member.status !== status) events.push({ type: status === "Inactive" ? "Left" : "Status change", from: member.status, to: status });
      }

      const payload = {
        ...data,
        share_code: data.share_code.toUpperCase(),
        nic: data.nic.toUpperCase(),
        business: businessId,
        shop: shopId,
        pay_frequency: payFrequency,
        wage_amount: amount,
        hourly_rate: hourly,
        work_days: workDays,
        leaving_date: leavingDate || null,
        status,
      };
      // TODO: send as multipart/form-data with the photo and documents, e.g.
      // const body = new FormData(form); files.forEach((f) => body.append("documents", f));
      // await fetch(`${API_URL}/staff/${isEdit ? `${member.id}/` : ""}`, { method: isEdit ? "PUT" : "POST", body });
      // The API should add the employment history entries (and a "Joined" entry for new staff).
      console.log(isEdit ? "Update employee" : "Create employee", payload, { historyEvents: events, documents: files.map((f) => f.name) });

      setDirty(false);
      router.push(isEdit ? `/staff/${member.id}` : "/staff");
      router.refresh();
    } catch {
      setSaveError("The employee could not be saved. Check your connection and try again.");
      setSaving(false);
    }
  }

  const errorCount = Object.keys(errors).length;
  const dayLabels = WORK_DAYS.map((d) => d.label);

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

          <FormSection title="Personal information" columns={2}>
            {/* Photo */}
            <div className="col-span-full flex flex-wrap items-center gap-4">
              <StaffAvatar name={member?.name ?? "New employee"} photoUrl={photoUrl} size="lg" />
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium hover:bg-gray-50">
                    <Camera className="size-4" aria-hidden="true" />
                    {photoUrl ? "Change photo" : "Upload photo"}
                    <input type="file" name="photo" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pickPhoto} />
                  </label>
                  {photoUrl && (
                    <button type="button" onClick={() => setPhotoUrl(undefined)} className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-muted hover:text-red-700">
                      <X className="size-4" aria-hidden="true" /> Remove
                    </button>
                  )}
                </div>
                <span className={errors.photo ? "text-xs text-red-700" : "text-xs text-muted"}>{errors.photo ?? "JPG or PNG, up to 2 MB. Optional."}</span>
              </div>
            </div>
            <TextField label="Full name" name="full_name" required full placeholder="e.g. Kamala Silva" defaultValue={member?.name} error={errors.full_name} />
            <TextField
              label="Employee share code"
              name="share_code"
              required
              defaultValue={member?.shareCode ?? nextCode}
              hint="Used to clock in. Must be unique."
              autoComplete="off"
              onInput={(e) => {
                e.currentTarget.value = e.currentTarget.value.toUpperCase();
              }}
              error={errors.share_code}
            />
            <TextField
              label="NIC / Passport number"
              name="nic"
              required
              placeholder="e.g. 200012345678"
              autoComplete="off"
              defaultValue={member?.nic}
              error={errors.nic}
            />
            <TextField
              label="Date of birth"
              name="dob"
              type="date"
              required
              max={today || undefined}
              defaultValue={member?.dateOfBirth}
              error={errors.dob}
            />
          </FormSection>

          <FormSection title="Contact details" columns={2}>
            <TextField label="Phone number" name="phone" type="tel" inputMode="tel" required placeholder="077 123 4567" defaultValue={member?.phone} error={errors.phone} />
            <TextField label="Email address" name="email" type="email" placeholder="Optional" defaultValue={member?.email} error={errors.email} />
            <TextField label="Residential address" name="address" required full placeholder="House no., street, town" defaultValue={member?.address} error={errors.address} />
            <TextField
              label="Emergency contact name"
              name="emergency_name"
              required
              placeholder="e.g. Sunil Silva"
              defaultValue={member?.emergencyName}
              error={errors.emergency_name}
            />
            <TextField label="Relationship" name="emergency_relation" placeholder="e.g. Father (optional)" defaultValue={member?.emergencyRelation} />
            <TextField
              label="Emergency contact number"
              name="emergency_phone"
              type="tel"
              inputMode="tel"
              required
              placeholder="071 234 5678"
              defaultValue={member?.emergencyPhone}
              error={errors.emergency_phone}
            />
          </FormSection>

          <FormSection title="Pay & working hours" columns={2}>
            <SelectField
              label="Payment frequency"
              name="pay_frequency"
              required
              value={payFrequency}
              onChange={(e) => setPayFrequency(e.target.value as PayFrequency)}
              options={PAY_FREQUENCIES}
            />
            <TextField
              label={`Basic salary / wage rate (LKR per ${{ Monthly: "month", Weekly: "week", Daily: "day", Hourly: "hour" }[payFrequency]})`}
              name="wage"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              required
              value={wageAmount}
              onChange={(e) => setWageAmount(e.target.value)}
              error={errors.wage}
            />
            <CalculatedField
              label="Hourly rate (for attendance pay and overtime)"
              value={hourly ? `${formatCurrency(hourly)} / hour` : "—"}
              hint={
                payFrequency === "Hourly"
                  ? "Same as the wage rate"
                  : `Salary ÷ ${{ Monthly: STAFF_RULES.hoursPerMonth, Weekly: STAFF_RULES.hoursPerWeek, Daily: STAFF_RULES.hoursPerDay }[payFrequency]} hours`
              }
              full
            />
            <TextField label="Usual shift start" name="shift_start" type="time" defaultValue={member?.shiftStart ?? "08:00"} />
            <TextField label="Usual shift end" name="shift_end" type="time" defaultValue={member?.shiftEnd ?? "17:00"} error={errors.shift_end} />
            <div className="col-span-full flex flex-col gap-1">
              <CheckboxChips
                label="Working days"
                options={dayLabels}
                value={WORK_DAYS.filter((d) => workDays.includes(d.value)).map((d) => d.label)}
                onChange={(labels) => {
                  setWorkDays(WORK_DAYS.filter((d) => labels.includes(d.label)).map((d) => d.value));
                  setDirty(true);
                  setErrors((prev) => withoutKey(prev, "work_days"));
                }}
              />
              {errors.work_days && <p className="text-xs text-red-700">{errors.work_days}</p>}
              <p className="text-xs text-muted">The usual shift and days are used as defaults in the weekly rota.</p>
            </div>
          </FormSection>

          <FormSection title="Notes">
            <TextAreaField label="Notes" name="notes" placeholder="Anything HR or the branch should know (optional)" defaultValue={member?.notes} />
          </FormSection>

        </form>
      }
      aside={
        <>
        <Alert>
            {isEdit
              ? "Changing the position, branch, pay, contract type or status adds an entry to Employment history."
              : "After saving, the employee can clock in with their share code and appears in the weekly rota."}
          </Alert>
          
          <KeyValueList
            title="Record info"
            items={[
              { label: "Employee ID", value: member?.id ?? "Generated on save" },
              { label: "Created date", value: member ? formatDate(member.createdAt) : "On save" },
              { label: "Created by", value: member?.createdBy ?? user.fullName },
            ]}
          />
          
          <FormSection title="Employment" columns={1}>
            <TextField
              label="Job position"
              name="position"
              required
              list="job-positions"
              placeholder="Pick or type a position"
              defaultValue={member?.role}
              error={errors.position}
            />
            <datalist id="job-positions">
              {JOB_POSITIONS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            <SelectField
              label="Employment type"
              name="employment_type"
              required
              placeholder="Select type"
              options={EMPLOYMENT_TYPES}
              defaultValue={member?.employmentType ?? ""}
              error={errors.employment_type}
            />
            <SelectField
              label="Business"
              name="business"
              required
              placeholder="Select business"
              value={businessId}
              onChange={(e) => {
                setBusinessId(e.target.value);
                if (!shops.some((s) => s.id === shopId && s.businessId === e.target.value)) setShopId("");
              }}
              options={businesses.map((b) => ({ value: b.id, label: b.name }))}
              error={errors.business}
            />
            <SelectField
              label="Shop (home branch)"
              name="shop"
              required
              disabled={!businessId}
              placeholder={businessId ? "Select shop" : "Select a business first"}
              value={shopId}
              onChange={(e) => setShopId(e.target.value)}
              options={shopOptions.map((s) => ({ value: s.id, label: s.name }))}
              hint="Extra branches can be added in Branch assignments"
              error={errors.shop}
            />
            <TextField label="Joining date" name="joining_date" type="date" required defaultValue={member?.joiningDate} error={errors.joining_date} />
            <TextField
              label="Leaving date"
              name="leaving_date"
              type="date"
              value={leavingDate}
              onChange={(e) => {
                setLeavingDate(e.target.value);
                // A leaving date in the past means the employee has left
                if (e.target.value && today && e.target.value <= today) setStatus("Inactive");
              }}
              hint="Optional. Fill in when the employee leaves."
              error={errors.leaving_date}
            />
            <SelectField
              label="Employee status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as "Active" | "Inactive")}
              options={["Active", "Inactive"]}
              hint="Inactive staff are hidden from rotas and attendance"
            />
          </FormSection>

          {(docs.view || docs.add) && (
          <FormSection title="Documents" description="NIC copy, CV, appointment letter, certificates.">
            {docs.view && documents.length > 0 && (
              <ul className="col-span-full flex flex-col divide-y divide-line rounded-lg border border-line">
                {documents.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                    <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-medium">{d.name}</span>
                    <Badge tone="neutral">{d.type}</Badge>
                  </li>
                ))}
              </ul>
            )}
            {docs.add && (
              <FileUploadField
                label={documents.length ? "Add more documents" : "Attach documents"}
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                multiple
                onFiles={(f) => {
                  setFiles(f);
                  setDirty(true);
                }}
              />
            )}
          </FormSection>
          )}
          
          <FormActions cancelHref={isEdit ? `/staff/${member.id}` : "/staff"} submitLabel={isEdit ? "Save changes" : "Save employee"} submitting={saving} />
        </>
      }
    />
  );
}