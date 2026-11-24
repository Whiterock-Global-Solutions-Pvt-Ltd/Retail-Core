"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { createUser, updateUser } from "@/lib/users/actions";
import {
  MIN_PASSWORD_LENGTH,
  SUPER_ADMIN_ROLE_ID,
  USER_STATUSES,
  checkUser,
  passwordProblems,
  permissionLabel,
  rolePermissions,
  type UserErrors,
} from "@/lib/users";
import type { Business, Shop } from "@/types";
import type { AppUser, Role, UserAccess, UserInput, UserStatus } from "@/types/users";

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
  businesses,
  shops,
  actorId,
}: {
  user?: AppUser;
  users: AppUser[];
  roles: Role[];
  businesses: Business[];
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
  const role = roles.find((r) => r.id === form.roleId);
  const isSuperAdmin = form.roleId === SUPER_ADMIN_ROLE_ID;
  const editingSelf = user?.id === actorId;

  const set = <K extends keyof UserInput>(key: K, value: UserInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setServerError(null);
  };
  const text = (key: "fullName" | "email" | "phone" | "username" | "password" | "confirmPassword") =>
    ({
      value: form[key] ?? "",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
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

  const setScope = (scope: UserAccess["scope"]) => {
    if (scope === "all") set("access", { scope: "all" });
    if (scope === "business") set("access", { scope: "business", businessId: businesses[0]?.id ?? "" });
    if (scope === "shops") set("access", { scope: "shops", shopIds: [] });
  };

  const toggleShop = (id: string) => {
    if (form.access.scope !== "shops") return;
    const ids = form.access.shopIds;
    set("access", { scope: "shops", shopIds: ids.includes(id) ? ids.filter((s) => s !== id) : [...ids, id] });
  };

  const submit = async () => {
    setShowErrors(true);
    if (Object.keys(errors).length) {
      setServerError("Fix the highlighted fields first.");
      return;
    }
    setSaving(true);
    try {
      const result = user ? await updateUser(user.id, form) : await createUser(form);
      if (!result.ok) {
        setSaving(false);
        setServerError(result.error);
        return;
      }
      router.push(`/users/${result.id}`);
      router.refresh();
    } catch (err) {
      setSaving(false);
      setServerError(err instanceof Error ? err.message : "Couldn't save the user. Try again.");
    }
  };

  const problems = passwordProblems(form.password ?? "", form.username);
  const rules = [
    { text: `At least ${MIN_PASSWORD_LENGTH} characters`, ok: (form.password ?? "").length >= MIN_PASSWORD_LENGTH },
    { text: "Both letters and numbers", ok: !problems.includes("Both letters and numbers") },
    { text: "Doesn't contain the username", ok: !problems.includes("Not containing the username") },
  ];

  return (
    <form
      noValidate
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex max-w-5xl flex-col gap-5"
    >
      <FormSection title="Personal details">
        <Field label="Full name" error={shown.fullName}>
          <input {...text("fullName")} autoComplete="off" />
        </Field>
        <Field label="Email" error={shown.email}>
          <input type="email" {...text("email")} autoComplete="off" />
        </Field>
        <Field label="Phone" error={shown.phone} hint="Mobile number, e.g. 077 123 4567">
          <input type="tel" inputMode="tel" {...text("phone")} autoComplete="off" />
        </Field>
      </FormSection>

      <FormSection
        title="Sign-in"
        description={
          user
            ? "To change this user's password, use Reset password on their page."
            : "Give the user this first password in person. They must choose their own the first time they sign in."
        }
      >
        <Field label="Username" error={shown.username} hint="Lowercase, e.g. nimal.p">
          <input {...text("username")} autoCapitalize="none" spellCheck={false} />
        </Field>
        {!user && (
          <>
            <Field label="First password" error={shown.password}>
              <input type="password" autoComplete="new-password" {...text("password")} />
              <ul className="m-0 mt-1 flex list-none flex-col gap-0.5 p-0 text-xs font-normal">
                {rules.map((r) => (
                  <li key={r.text} className={r.ok ? "text-green-700" : "text-muted"}>
                    {r.ok ? "✓" : "○"} {r.text}
                  </li>
                ))}
              </ul>
            </Field>
            <Field label="Confirm password" error={shown.confirmPassword}>
              <input type="password" autoComplete="new-password" {...text("confirmPassword")} />
            </Field>
          </>
        )}
      </FormSection>

      <FormSection title="Role & access" columns={1}>
        <div className="grid gap-4 md:grid-cols-[minmax(0,320px)_1fr]">
          <Field label="Role" error={shown.roleId} hint={editingSelf ? "You can't change your own role." : undefined}>
            <select
              value={form.roleId}
              onChange={(e) => chooseRole(e.target.value)}
              disabled={editingSelf}
              className={cn(inputCls, shown.roleId && errorCls, "disabled:bg-gray-50 disabled:text-muted")}
            >
              <option value="">Choose a role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="rounded-lg border border-line bg-gray-50 px-4 py-3 text-[13px]">
            {role ? (
              <>
                <p className="m-0 font-semibold text-gray-900">{role.name}</p>
                <p className="m-0 mt-0.5 text-muted">{role.description}</p>
                <p className="m-0 mt-2 text-gray-700">
                  {rolePermissions(role).length
                    ? rolePermissions(role).map(permissionLabel).join(" · ")
                    : "No permissions — can only sign in."}
                </p>
              </>
            ) : (
              <p className="m-0 text-muted">Choose a role to see what this user will be able to do.</p>
            )}
          </div>
        </div>

        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0" aria-invalid={shown.access ? true : undefined}>
          <legend className="mb-2 p-0 text-[13px] font-medium text-gray-700">Business / shop access</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All businesses"],
                ["business", "One business (all its shops)"],
                ["shops", "Specific shops"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm",
                  form.access.scope === value ? "border-brand bg-brand-soft font-medium" : "border-gray-300 bg-white",
                  isSuperAdmin && value !== "all" && "cursor-not-allowed opacity-50",
                )}
              >
                <input
                  type="radio"
                  name="scope"
                  checked={form.access.scope === value}
                  disabled={isSuperAdmin && value !== "all"}
                  onChange={() => setScope(value)}
                />
                {label}
              </label>
            ))}
          </div>

          {form.access.scope === "business" && (
            <select
              aria-label="Business"
              value={form.access.businessId}
              onChange={(e) => set("access", { scope: "business", businessId: e.target.value })}
              className={cn(inputCls, "max-w-sm")}
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}

          {form.access.scope === "shops" && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {businesses.map((b) => (
                <div key={b.id} className="rounded-lg border border-line p-3">
                  <p className="m-0 mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{b.name}</p>
                  {shops
                    .filter((s) => s.businessId === b.id)
                    .map((s) => (
                      <label key={s.id} className="flex items-center gap-2 py-1 text-sm">
                        <input
                          type="checkbox"
                          checked={form.access.scope === "shops" && form.access.shopIds.includes(s.id)}
                          onChange={() => toggleShop(s.id)}
                        />
                        {s.name}
                      </label>
                    ))}
                </div>
              ))}
            </div>
          )}
          {isSuperAdmin && <p className="m-0 text-xs text-muted">A Super Admin always has access to all businesses.</p>}
          {shown.access && (
            <p role="alert" className="m-0 text-xs text-red-700">
              {shown.access}
            </p>
          )}
        </fieldset>
      </FormSection>

      <FormSection title="Account status" columns={1}>
        <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
          <legend className="sr-only">Status</legend>
          {USER_STATUSES.map((s) => (
            <label
              key={s}
              className={cn(
                "flex min-w-[200px] flex-1 cursor-pointer items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
                form.status === s ? "border-brand bg-brand-soft" : "border-gray-300 bg-white",
                editingSelf && s !== "Active" && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="radio"
                name="status"
                className="mt-[3px] shrink-0"
                checked={form.status === s}
                disabled={editingSelf && s !== "Active"}
                onChange={() => set("status", s)}
              />
              <span>
                <span className="block font-medium">{s}</span>
                <span className="block text-xs text-muted">{STATUS_HINT[s]}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {shown.status && (
          <p role="alert" className="m-0 text-xs text-red-700">
            {shown.status}
          </p>
        )}
      </FormSection>

      {serverError && (
        <p role="alert" className="m-0 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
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
      {description && <p className="mb-0 mt-1 text-sm text-muted">{description}</p>}
      <div
        className={cn(
          "mt-4 grid gap-4",
          columns === 1 ? "grid-cols-1" : columns === 3 ? "md:grid-cols-3" : "md:grid-cols-2",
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