"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { createUser, updateUser } from "@/lib/users/actions";
import {
  MIN_PASSWORD_LENGTH,
  SUPER_ADMIN_ROLE_ID,
  USER_STATUSES,
  checkUser,
  passwordProblems,
  type UserErrors,
} from "@/lib/users";
import type { Shop } from "@/types";
import type {
  AppUser,
  Role,
  UserAccess,
  UserInput,
  UserStatus,
} from "@/types/users";

const inputCls =
  "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const errorCls = "border-red-400 focus:border-red-500 focus:ring-red-200";

const STATUS_HINT: Record<UserStatus, string> = {
  Active: "Can sign in.",
  Inactive: "Can't sign in. Use for people who have left.",
  Suspended: "Can't sign in, temporarily — e.g. while something is checked.",
};

export function UserForm({
  user,
  users,
  roles,
  shops,
  actorId,
}: {
  user?: AppUser;
  users: AppUser[];
  roles: Role[];
  shops: Shop[];
  actorId: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<UserInput>(() => ({
    fullName: user?.fullName ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    username: user?.username ?? "",
    roleId: user?.roleId ?? "",
    access: user?.access ?? { scope: "shops", shopIds: [] },
    status: user?.status ?? "Active",
    password: "",
    confirmPassword: "",
  }));
  const [showErrors, setShowErrors] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const errors: UserErrors = useMemo(
    () => checkUser(form, { users, roles, shops, editing: user, actorId }),
    [form, users, roles, shops, user, actorId],
  );
  const shown = showErrors ? errors : {};
  const isSuperAdmin = form.roleId === SUPER_ADMIN_ROLE_ID;
  const editingSelf = user?.id === actorId;

  const set = <K extends keyof UserInput>(key: K, value: UserInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setServerError(null);
  };
  const text = (
    key:
      | "fullName"
      | "email"
      | "phone"
      | "username"
      | "password"
      | "confirmPassword",
  ) =>
    ({
      value: form[key] ?? "",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        set(key, e.target.value),
      className: cn(inputCls, shown[key] && errorCls),
      "aria-invalid": shown[key] ? true : undefined,
    }) as const;

  const chooseRole = (roleId: string) => {
    setForm((f) => ({
      ...f,
      roleId,
      // A Super Admin always sees everything.
      access: roleId === SUPER_ADMIN_ROLE_ID ? { scope: "all" } : f.access,
    }));
    setServerError(null);
  };

  const setScope = (scope: UserAccess["scope"]) =>
    set(
      "access",
      scope === "all" ? { scope: "all" } : { scope: "shops", shopIds: [] },
    );

  const toggleShop = (id: string) => {
    if (form.access.scope !== "shops") return;
    const ids = form.access.shopIds;
    set("access", {
      scope: "shops",
      shopIds: ids.includes(id) ? ids.filter((s) => s !== id) : [...ids, id],
    });
  };

  const submit = async () => {
    setShowErrors(true);
    if (Object.keys(errors).length) {
      setServerError("Fix the highlighted fields first.");
      return;
    }
    setSaving(true);
    try {
      const result = user
        ? await updateUser(user.id, form)
        : await createUser(form);
      if (!result.ok) {
        setSaving(false);
        setServerError(result.error);
        return;
      }
      router.push(`/users/${result.id}`);
      router.refresh();
    } catch (err) {
      setSaving(false);
      setServerError(
        err instanceof Error
          ? err.message
          : "Couldn't save the user. Try again.",
      );
    }
  };

  const problems = passwordProblems(form.password ?? "", form.username);
  const rules = [
    {
      text: `At least ${MIN_PASSWORD_LENGTH} characters`,
      ok: (form.password ?? "").length >= MIN_PASSWORD_LENGTH,
    },
    {
      text: "Both letters and numbers",
      ok: !problems.includes("Both letters and numbers"),
    },
    {
      text: "Doesn't contain the username",
      ok: !problems.includes("Not containing the username"),
    },
  ];

  return (
    <form
      noValidate
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex max-w-6xl flex-col gap-4"
    >
      <FormSection
        title="User details"
        columns={3}
        description={
          user
            ? "To change this user's password, use Reset password on their page."
            : "Give the user the first password in person. They must choose their own the first time they sign in."
        }
      >
        <Field label="Full name" error={shown.fullName}>
          <input {...text("fullName")} autoComplete="off" />
        </Field>
        <Field label="Email" error={shown.email}>
          <input type="email" {...text("email")} autoComplete="off" />
        </Field>
        <Field label="Phone" error={shown.phone} hint="e.g. 077 123 4567">
          <input
            type="tel"
            inputMode="tel"
            {...text("phone")}
            autoComplete="off"
          />
        </Field>
        <Field
          label="Username"
          error={shown.username}
          hint="Lowercase, e.g. nimal.p"
        >
          <input
            {...text("username")}
            autoCapitalize="none"
            spellCheck={false}
          />
        </Field>
        {!user && (
          <>
            <Field label="First password" error={shown.password}>
              <input
                type="password"
                autoComplete="new-password"
                {...text("password")}
              />
              <ul className="m-0 flex list-none flex-wrap gap-x-3 gap-y-0.5 p-0 text-xs font-normal">
                {rules.map((r) => (
                  <li
                    key={r.text}
                    className={r.ok ? "text-green-700" : "text-muted"}
                  >
                    {r.ok ? "✓" : "○"} {r.text}
                  </li>
                ))}
              </ul>
            </Field>
            <Field label="Confirm password" error={shown.confirmPassword}>
              <input
                type="password"
                autoComplete="new-password"
                {...text("confirmPassword")}
              />
            </Field>
          </>
        )}
      </FormSection>

      <FormSection title="Role & access" columns={2}>
        <div className="flex flex-col gap-4">
          <Field
            label="Role"
            error={shown.roleId}
            hint={editingSelf ? "You can't change your own role." : undefined}
          >
            <select
              value={form.roleId}
              onChange={(e) => chooseRole(e.target.value)}
              disabled={editingSelf}
              className={cn(
                inputCls,
                shown.roleId && errorCls,
                "disabled:bg-gray-50 disabled:text-muted",
              )}
            >
              <option value="">Choose a role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>

          <Segmented
            name="status"
            label="Account status"
            value={form.status}
            onChange={(s) => set("status", s)}
            options={USER_STATUSES.map((s) => ({
              value: s,
              label: s,
              disabled: editingSelf && s !== "Active",
            }))}
            hint={STATUS_HINT[form.status]}
            error={shown.status}
          />
        </div>

        <Segmented
          name="scope"
          label="Business / shop access"
          value={form.access.scope}
          onChange={setScope}
          options={[
            { value: "all", label: "All" },
            { value: "shops", label: "Specific", disabled: isSuperAdmin },
          ]}
          hint={
            isSuperAdmin
              ? "A Super Admin always has access to all businesses / shops."
              : undefined
          }
          error={shown.access}
        >
          {form.access.scope === "shops" && (
            <ShopMultiSelect
              shops={shops}
              selected={form.access.shopIds}
              onToggle={toggleShop}
              invalid={!!shown.access}
            />
          )}
        </Segmented>
      </FormSection>

      {serverError && (
        <p
          role="alert"
          className="m-0 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {serverError}
        </p>
      )}

      <FormActions
        cancelHref={user ? `/users/${user.id}` : "/users"}
        submitLabel={user ? "Save changes" : "Create user"}
        submitting={saving}
      />
    </form>
  );
}

/** Compact radio group shown as a row of toggle buttons. */
function Segmented<T extends string>({
  name,
  label,
  value,
  onChange,
  options,
  hint,
  error,
  children,
  className,
}: {
  className?: string;
  name: string;
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; disabled?: boolean }[];
  hint?: string;
  error?: string;
  children?: React.ReactNode;
}) {
  return (
    <fieldset
      className={cn(
        "m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0",
        className,
      )}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-1.5 p-0 text-[13px] font-medium text-gray-700">
        {label}
      </legend>
      <div className="flex h-11 gap-1 rounded-lg border border-gray-300 bg-white p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "flex flex-1 cursor-pointer items-center justify-center rounded-md text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/30",
              value === o.value
                ? "bg-brand font-medium text-white"
                : "text-gray-700 hover:bg-gray-50",
              o.disabled &&
                "cursor-not-allowed opacity-40 hover:bg-transparent",
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === o.value}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
      {children}
      {error ? (
        <p role="alert" className="m-0 text-xs text-red-700">
          {error}
        </p>
      ) : (
        hint && <p className="m-0 text-xs text-muted">{hint}</p>
      )}
    </fieldset>
  );
}

/** Dropdown with a checkbox per business / shop. Chosen ones show as removable chips. */
function ShopMultiSelect({
  shops,
  selected,
  onToggle,
  invalid,
}: {
  shops: Shop[];
  selected: string[];
  onToggle: (id: string) => void;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const chosen = shops.filter((s) => selected.includes(s.id));

  return (
    <div ref={ref} className="relative max-w-xl">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Businesses / shops"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          inputCls,
          "flex h-auto min-h-11 items-center justify-between gap-2 py-1.5 text-left",
          invalid && errorCls,
        )}
      >
        {chosen.length ? (
          <span className="flex flex-wrap gap-1.5">
            {chosen.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-2 py-0.5 text-[13px] font-medium text-gray-900"
              >
                {s.name}
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Remove ${s.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggle(s.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      onToggle(s.id);
                    }
                  }}
                  className="cursor-pointer text-muted hover:text-gray-900"
                >
                  ×
                </span>
              </span>
            ))}
          </span>
        ) : (
          <span className="text-muted">Choose businesses / shops</span>
        )}
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="h-4 w-4 shrink-0 text-gray-600"
          fill="currentColor"
        >
          <path d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-multiselectable
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-gray-300 bg-white py-1 shadow-lg"
        >
          {shops.map((s) => {
            const checked = selected.includes(s.id);
            return (
              <li key={s.id} role="option" aria-selected={checked}>
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50",
                    checked && "font-medium",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(s.id)}
                  />
                  {s.name}
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
      {label}
      {children}
      {error ? (
        <span role="alert" className="text-xs font-normal text-red-700">
          {error}
        </span>
      ) : (
        hint && <span className="text-xs font-normal text-muted">{hint}</span>
      )}
    </label>
  );
}

function FormSection({
  title,
  description,
  columns = 2,
  children,
}: {
  title: string;
  description?: string;
  columns?: 1 | 2 | 3;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="m-0 text-base font-semibold text-gray-900">{title}</h2>
      {description && (
        <p className="mb-0 mt-1 text-sm text-muted">{description}</p>
      )}
      <div
        className={cn(
          "mt-4 grid gap-4",
          columns === 1
            ? "grid-cols-1"
            : columns === 3
              ? "md:grid-cols-3"
              : "md:grid-cols-2",
        )}
      >
        {children}
      </div>
    </section>
  );
}

function FormActions({
  cancelHref,
  submitLabel,
  submitting,
}: {
  cancelHref: string;
  submitLabel: string;
  submitting: boolean;
}) {
  return (
    <div className="flex justify-end gap-3">
      <a
        href={cancelHref}
        className="inline-flex h-11 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700"
      >
        Cancel
      </a>
      <button
        type="submit"
        disabled={submitting}
        className="h-11 rounded-lg bg-brand px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}
