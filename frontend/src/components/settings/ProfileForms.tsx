"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { changePassword, savePreferences, updateProfile } from "@/lib/settings/actions";
import { NOTIFICATION_OPTIONS } from "@/lib/settings";
import { normalisePhone, passwordProblems } from "@/lib/users";
import { Field, Switch, errorCls, inputCls } from "./SettingsBits";
import type { ProfileInput, UserPreferences } from "@/types/settings";
import type { PermissionKey } from "@/types/users";

type Message = { tone: "ok" | "err"; text: string } | null;

function Status({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p
      role={message.tone === "err" ? "alert" : "status"}
      className={cn("m-0 text-sm", message.tone === "err" ? "text-red-700" : "text-green-700")}
    >
      {message.text}
    </p>
  );
}

/** Name, email and phone. Username, role and access are changed by an admin in Users & Roles. */
export function ProfileDetailsForm({ initial, username }: { initial: ProfileInput; username: string }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();
  // After saving, show the values as stored (e.g. the phone number tidied to "077 123 4567").
  useEffect(() => setForm(initial), [initial.fullName, initial.email, initial.phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = (Object.keys(initial) as (keyof ProfileInput)[]).some((k) => form[k] !== initial[k]);

  const errors = {
    fullName: form.fullName.trim().length < 2 ? "Enter your full name." : undefined,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ? undefined : "Enter a valid email address.",
    phone: normalisePhone(form.phone) ? undefined : "Enter a 10-digit phone number, e.g. 077 123 4567.",
  };
  const set = (key: keyof ProfileInput) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setMessage(null);
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const first = errors.fullName ?? errors.email ?? errors.phone;
        if (first) return setMessage({ tone: "err", text: first });
        startTransition(async () => {
          const result = await updateProfile(form);
          if (!result.ok) return setMessage({ tone: "err", text: result.error });
          setMessage({ tone: "ok", text: "Profile saved." });
          router.refresh();
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={dirty ? errors.fullName : undefined}>
          <input
            value={form.fullName}
            onChange={set("fullName")}
            className={cn(inputCls, dirty && errors.fullName && errorCls)}
          />
        </Field>
        <Field label="Username" hint="Ask an admin to change your username">
          <input value={username} disabled className={inputCls} />
        </Field>
        <Field label="Email" error={dirty ? errors.email : undefined}>
          <input
            type="email"
            value={form.email}
            onChange={set("email")}
            className={cn(inputCls, dirty && errors.email && errorCls)}
          />
        </Field>
        <Field label="Phone" error={dirty ? errors.phone : undefined}>
          <input
            type="tel"
            value={form.phone}
            onChange={set("phone")}
            className={cn(inputCls, dirty && errors.phone && errorCls)}
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Status message={message} />
        <div className="ml-auto">
          <Button type="submit" disabled={!dirty || pending}>
            {pending ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </div>
    </form>
  );
}

/** Change your own password. Django checks the current one. */
export function PasswordForm({ username, minLength }: { username: string; minLength: number }) {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();

  const problems = passwordProblems(form.newPassword, username);
  const rules = [
    { text: `At least ${minLength} characters`, ok: form.newPassword.length >= minLength },
    { text: "Both letters and numbers", ok: !!form.newPassword && !problems.includes("Both letters and numbers") },
    {
      text: "Doesn't contain your username",
      ok: !!form.newPassword && !problems.includes("Not containing the username"),
    },
    {
      text: "Different from your current password",
      ok: !!form.newPassword && form.newPassword !== form.currentPassword,
    },
  ];
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setMessage(null);
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.currentPassword) return setMessage({ tone: "err", text: "Enter your current password." });
        if (rules.some((r) => !r.ok))
          return setMessage({ tone: "err", text: "The new password doesn't meet the rules yet." });
        if (form.newPassword !== form.confirmPassword)
          return setMessage({ tone: "err", text: "The new passwords don't match." });
        startTransition(async () => {
          const result = await changePassword(form);
          if (!result.ok) return setMessage({ tone: "err", text: result.error });
          setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
          setMessage({ tone: "ok", text: "Password changed. Use it the next time you sign in." });
        });
      }}
    >
      {/* Hidden username helps password managers save the new password against the right account. */}
      <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Current password">
          <input
            type="password"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={set("currentPassword")}
            className={inputCls}
          />
        </Field>
        <Field label="New password">
          <input
            type="password"
            autoComplete="new-password"
            value={form.newPassword}
            onChange={set("newPassword")}
            className={inputCls}
          />
        </Field>
        <Field label="Confirm new password">
          <input
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={set("confirmPassword")}
            className={inputCls}
          />
        </Field>
      </div>
      <ul className="m-0 grid list-none gap-x-4 gap-y-0.5 p-0 text-xs sm:grid-cols-2">
        {rules.map((r) => (
          <li key={r.text} className={r.ok ? "text-green-700" : "text-muted"}>
            {r.ok ? "✓" : "○"} {r.text}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Status message={message} />
        <div className="ml-auto">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Change password"}
          </Button>
        </div>
      </div>
    </form>
  );
}

/** Which notification emails you get. Only the ones your role can act on are offered. */
export function PreferencesForm({
  initial,
  permissions,
  emailEnabled,
}: {
  initial: UserPreferences;
  permissions: "*" | PermissionKey[];
  emailEnabled: boolean;
}) {
  const router = useRouter();
  const [prefs, setPrefs] = useState(initial);
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();
  const options = NOTIFICATION_OPTIONS.filter((o) => !o.needs || permissions === "*" || permissions.includes(o.needs));
  const dirty = options.some((o) => prefs[o.key] !== initial[o.key]);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await savePreferences(prefs);
          if (!result.ok) return setMessage({ tone: "err", text: result.error });
          setMessage({ tone: "ok", text: "Notification choices saved." });
          router.refresh();
        });
      }}
    >
      {!emailEnabled && (
        <p className="m-0 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Email notifications are turned off for everyone in Settings, so none will be sent for now.
        </p>
      )}
      <div className="grid gap-2">
        {options.map((o) => (
          <Switch
            key={o.key}
            label={o.label}
            hint={o.hint}
            checked={prefs[o.key]}
            onChange={(v) => {
              setPrefs((p) => ({ ...p, [o.key]: v }));
              setMessage(null);
            }}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Status message={message} />
        <div className="ml-auto">
          <Button type="submit" variant="secondary" disabled={!dirty || pending}>
            {pending ? "Saving…" : "Save choices"}
          </Button>
        </div>
      </div>
    </form>
  );
}