"use client";

import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { saveSettings } from "@/lib/settings/actions";
import {
  DATE_FORMATS,
  NUMBER_LIMITS,
  SETTING_LABELS,
  TIME_ZONES,
  SETTINGS_TABS,
  WEEK_STARTS,
  checkSettings,
  type SettingErrors,
  type SettingsTab,
} from "@/lib/settings";
import { Field, NumberInput, Switch, errorCls, inputCls } from "./SettingsBits";
import type { DateFormat, SettingKey, SystemSettings, WeekStart } from "@/types/settings";

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <header className="mb-4">
        <h2 className="m-0 text-base font-semibold text-gray-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </header>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

/**
 * All system settings as tabs. It's one form underneath: switching tabs keeps your edits,
 * and "Save settings" saves every tab at once. Only changed values are logged.
 */
export function SettingsForm({
  settings,
  canEdit,
  initialTab = "business",
}: {
  settings: SystemSettings;
  canEdit: boolean;
  initialTab?: SettingsTab;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [form, setForm] = useState<SystemSettings>(settings);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => setForm(settings), [settings]);

  const errors: SettingErrors = useMemo(() => checkSettings(form), [form]);
  const shown = showErrors ? errors : {};
  const dirty = (Object.keys(SETTING_LABELS) as SettingKey[]).filter((k) => form[k] !== settings[k]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty.length) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty.length]);

  const openTab = (id: SettingsTab) => {
    setTab(id);
    // Keep the tab in the address bar so it survives a refresh and can be linked to.
    window.history.replaceState(null, "", `?tab=${id}`);
  };
  const tabHas = (id: SettingsTab, keys: SettingKey[]) =>
    SETTINGS_TABS.find((t) => t.id === id)!.fields.some((f) => keys.includes(f));

  const set = <K extends SettingKey>(key: K, value: SystemSettings[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setMessage(null);
  };
  const text = (
    key: "companyName" | "companyEmail" | "companyPhone" | "companyAddress" | "registrationNo" | "emailSenderName",
  ) => ({
    value: form[key],
    disabled: !canEdit,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
    className: cn(inputCls, shown[key] && errorCls),
  });
  const number = (key: SettingKey, hint?: string) => {
    const limit = NUMBER_LIMITS[key]!;
    return (
      <Field label={SETTING_LABELS[key]} hint={hint} error={shown[key]}>
        <NumberInput
          value={form[key] as number}
          onChange={(v) => set(key, v as never)}
          unit={limit.unit}
          min={limit.min}
          max={limit.max}
          invalid={!!shown[key]}
          disabled={!canEdit}
        />
      </Field>
    );
  };

  const save = () => {
    setShowErrors(true);
    const bad = Object.keys(errors) as SettingKey[];
    if (bad.length) {
      // Jump to the first tab with a problem, so the highlighted field is visible.
      const first = SETTINGS_TABS.find((t) => tabHas(t.id, bad));
      if (first && first.id !== tab) openTab(first.id);
      setMessage({ tone: "err", text: "Fix the highlighted settings first." });
      return;
    }
    startTransition(async () => {
      const result = await saveSettings(form);
      if (!result.ok) return setMessage({ tone: "err", text: result.error });
      setShowErrors(false);
      setMessage({
        tone: "ok",
        text: `Saved. ${result.id} change${result.id === "1" ? "" : "s"} recorded in the audit log.`,
      });
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Settings" className="flex flex-wrap gap-1 border-b border-line print:hidden">
        {SETTINGS_TABS.map((t) => {
          const active = t.id === tab;
          const changed = tabHas(t.id, dirty);
          const broken = showErrors && tabHas(t.id, Object.keys(errors) as SettingKey[]);
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${t.id}`}
              onClick={() => openTab(t.id)}
              className={cn(
                "-mb-px inline-flex h-11 items-center gap-1.5 border-0 border-b-2 bg-transparent px-3.5 text-sm",
                active
                  ? "border-brand font-semibold text-gray-900"
                  : "border-transparent text-muted hover:text-gray-900",
              )}
            >
              {t.label}
              {(changed || broken) && (
                <span
                  className={cn("h-1.5 w-1.5 rounded-full", broken ? "bg-red-600" : "bg-amber-500")}
                  aria-label={broken ? "has errors" : "unsaved changes"}
                />
              )}
            </button>
          );
        })}
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="flex min-w-0 max-w-4xl flex-col gap-5"
      >
        {!canEdit && (
          <p className="m-0 rounded-lg border border-line bg-gray-50 px-4 py-3 text-sm text-muted">
            You can view these settings. Only users with “Manage System Settings” can change them.
          </p>
        )}

        <div id="panel-business" role="tabpanel" aria-labelledby="tab-business" hidden={tab !== "business"}>
          <FormSection title="Business details" description="Shown on printed reports and in emails.">
            <Field label={SETTING_LABELS.companyName} error={shown.companyName}>
              <input {...text("companyName")} />
            </Field>
            <Field label={SETTING_LABELS.registrationNo}>
              <input {...text("registrationNo")} />
            </Field>
            <Field label={SETTING_LABELS.companyEmail} error={shown.companyEmail}>
              <input type="email" {...text("companyEmail")} />
            </Field>
            <Field label={SETTING_LABELS.companyPhone}>
              <input type="tel" {...text("companyPhone")} />
            </Field>
            <Field label={SETTING_LABELS.companyAddress} className="col-span-full">
              <input {...text("companyAddress")} />
            </Field>
          </FormSection>
        </div>

        <div id="panel-regional" role="tabpanel" aria-labelledby="tab-regional" hidden={tab !== "regional"}>
          <FormSection title="Regional">
            <Field label={SETTING_LABELS.timeZone} error={shown.timeZone}>
              <select
                value={form.timeZone}
                disabled={!canEdit}
                onChange={(e) => set("timeZone", e.target.value)}
                className={inputCls}
              >
                {TIME_ZONES.map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </Field>
            <Field label={SETTING_LABELS.dateFormat}>
              <select
                value={form.dateFormat}
                disabled={!canEdit}
                onChange={(e) => set("dateFormat", e.target.value as DateFormat)}
                className={inputCls}
              >
                {DATE_FORMATS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.example}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={SETTING_LABELS.weekStart} hint="Used for weekly totals and the staff rota">
              <select
                value={form.weekStart}
                disabled={!canEdit}
                onChange={(e) => set("weekStart", e.target.value as WeekStart)}
                className={inputCls}
              >
                {WEEK_STARTS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </Field>
            <Field label="Currency" hint="Set when the system is installed">
              <input value="Sri Lankan rupee (LKR)" disabled className={inputCls} />
            </Field>
          </FormSection>
        </div>

        <div id="panel-approvals" role="tabpanel" aria-labelledby="tab-approvals" hidden={tab !== "approvals"}>
          <FormSection title="Approvals" description="Which changes need a manager to approve them.">
            <Switch
              label={SETTING_LABELS.attendanceEditsNeedApproval}
              hint="Changes to clock-in and clock-out times need a manager's approval"
              checked={form.attendanceEditsNeedApproval}
              disabled={!canEdit}
              onChange={(v) => set("attendanceEditsNeedApproval", v)}
            />
            {number("cashDifferenceLimit", "A daily report over this needs a written explanation")}
            {number("expenseApprovalLimit", "Expenses up to this are approved automatically")}
          </FormSection>
        </div>

        <div id="panel-stock" role="tabpanel" aria-labelledby="tab-stock" hidden={tab !== "stock"}>
          <FormSection title="Stock">
            {number("defaultReorderLevel", "Filled in for new products; can be changed per product")}
            <Switch
              label={SETTING_LABELS.allowNegativeStock}
              hint="Let sales go through when the system shows too little stock (they are marked with a warning). Off blocks those sales."
              checked={form.allowNegativeStock}
              disabled={!canEdit}
              onChange={(v) => set("allowNegativeStock", v)}
            />
          </FormSection>
        </div>

        <div id="panel-security" role="tabpanel" aria-labelledby="tab-security" hidden={tab !== "security"}>
          <FormSection title="Security" description="Applies to every user at their next sign-in.">
            {number("minPasswordLength", "8 or more is recommended")}
            {number("passwordExpiryDays", "0 = passwords never expire")}
            {number("maxFailedLogins", "The account is locked until an admin unlocks it")}
            {number("idleTimeoutMinutes", "Signs users out after this long without activity")}
          </FormSection>
        </div>

        <div
          id="panel-notifications"
          role="tabpanel"
          aria-labelledby="tab-notifications"
          hidden={tab !== "notifications"}
        >
          <FormSection
            title="Notifications"
            description="Each user chooses which emails they get on their own Profile page."
          >
            <Switch
              label={SETTING_LABELS.emailNotifications}
              hint="Turn off to stop all notification emails, for everyone"
              checked={form.emailNotifications}
              disabled={!canEdit}
              onChange={(v) => set("emailNotifications", v)}
            />
            <Field
              label={SETTING_LABELS.emailSenderName}
              error={shown.emailSenderName}
              hint="Shown as “From” in emails"
            >
              <input {...text("emailSenderName")} disabled={!canEdit || !form.emailNotifications} />
            </Field>
            <Switch
              label={SETTING_LABELS.alertSound}
              hint="Play a short chime when the daily “Needs your attention” pop-up opens"
              checked={form.alertSound}
              disabled={!canEdit}
              onChange={(v) => set("alertSound", v)}
            />
          </FormSection>
        </div>

        {canEdit && (
          <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface/95 px-4 py-3 shadow-sm backdrop-blur">
            <p
              role={message?.tone === "err" ? "alert" : "status"}
              className={cn(
                "m-0 text-sm",
                message?.tone === "err" ? "text-red-700" : message?.tone === "ok" ? "text-green-700" : "text-muted",
              )}
            >
              {message?.text ??
                (dirty.length ? `${dirty.length} unsaved change${dirty.length === 1 ? "" : "s"}` : "No changes")}
            </p>
            <div className="flex gap-2">
              {dirty.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    setForm(settings);
                    setShowErrors(false);
                    setMessage(null);
                  }}
                >
                  Discard
                </Button>
              )}
              <Button type="submit" disabled={!dirty.length || pending}>
                {pending ? "Saving…" : "Save settings"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}