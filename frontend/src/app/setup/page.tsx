"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Circle,
  Clock,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  Mail,
  MapPin,
  PartyPopper,
  Pencil,
  Phone,
  Store,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AuthPhotoShell,
  GlassCard,
  GlassMessage,
  GlassPillLink,
  GlassSelect,
  GlassTextField,
  GoldButton,
} from "@/components/auth/AuthGlass";
import {
  CURRENCIES,
  EMPTY_SETUP,
  SETUP_STEPS,
  STEP_FIELDS,
  checkSetup,
  ownerPasswordRules,
  type SetupErrors,
  type SetupField,
  type SetupInput,
} from "@/lib/setup";
import { createSuperAdmin } from "@/lib/auth/actions";

const STRENGTH = [
  { label: "Too weak", bar: "bg-red-400" },
  { label: "Weak", bar: "bg-red-400" },
  { label: "Fair", bar: "bg-amber-400" },
  { label: "Good", bar: "bg-emerald-400" },
  { label: "Strong", bar: "bg-emerald-400" },
];

const icon = (Icon: typeof User) => <Icon className="size-[18px]" aria-hidden="true" />;

/**
 * First-run setup, in 4 steps: owner account → first business → first shop → review.
 * Creates the Super Admin (business owner) with full access. Only ever used once; after that,
 * new users are added from Users & Roles (the backend refuses this once a Super Admin exists).
 */
export default function SetupPage() {
  const [values, setValues] = useState<SetupInput>(EMPTY_SETUP);
  const [errors, setErrors] = useState<SetupErrors>({});
  const [step, setStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const set = <K extends SetupField>(field: K, value: SetupInput[K]) => {
    setValues((v) => ({ ...v, [field]: value }));
    // Clear a field's error as soon as it's edited
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };
  const text = (field: SetupField) => ({
    id: field,
    name: field,
    value: values[field] as string,
    error: errors[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(field, e.target.value as never),
  });

  const goTo = (next: number) => {
    setFormError(null);
    setStep(next);
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const focusFirstError = (errs: SetupErrors) => {
    const first = Object.keys(errs)[0];
    if (first) requestAnimationFrame(() => document.getElementById(first)?.focus());
  };

  const next = () => {
    const errs = checkSetup(values, STEP_FIELDS[step]);
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirstError(errs);
    goTo(step + 1);
  };

  const submit = async () => {
    const errs = checkSetup(values);
    if (Object.keys(errs).length) {
      setErrors(errs);
      // Jump back to the first step that has a problem
      const bad = STEP_FIELDS.findIndex((fields) => fields.some((f) => errs[f]));
      if (bad !== -1 && bad !== step) goTo(bad);
      return focusFirstError(errs);
    }
    setBusy(true);
    setFormError(null);
    try {
      const result = await createSuperAdmin(values);
      if (result.ok) setCreatedEmail(result.email);
      else {
        setFormError(result.error);
        if (result.fieldErrors) {
          setErrors(result.fieldErrors);
          const bad = STEP_FIELDS.findIndex((fields) => fields.some((f) => result.fieldErrors?.[f]));
          if (bad !== -1) goTo(bad);
        }
      }
    } catch {
      setFormError("Couldn't create the account. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const rules = ownerPasswordRules(values.password, values.confirmPassword, values.email);
  const score = rules.slice(0, 4).filter((r) => r.ok).length;

  /* ---------- Finished ---------- */
  if (createdEmail) {
    return (
      <AuthPhotoShell blurredArt>
        <GlassCard className="max-w-lg text-center">
          <span className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-sidebar-accent to-brand-5 text-sidebar shadow-lg shadow-black/30">
            <PartyPopper className="size-8" aria-hidden="true" />
          </span>
          <h1 className="text-3xl font-bold tracking-tight">Your system is ready</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-white/75">
            {values.businessName.trim()} is set up, and you&apos;re the Super Admin.
          </p>
          <dl className="mx-auto my-6 grid max-w-sm gap-2 rounded-2xl border border-white/15 bg-white/5 p-4 text-left text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-white/60">Sign in with</dt>
              <dd className="m-0 min-w-0 font-semibold [overflow-wrap:anywhere]">{createdEmail}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/60">Two-step verification</dt>
              <dd className="m-0 font-semibold">{values.twoFactor ? "On (SMS)" : "Off"}</dd>
            </div>
          </dl>
          <Link
            href="/login"
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sidebar-accent to-brand-5 text-[15px] font-bold text-sidebar no-underline shadow-lg shadow-black/30 transition-[transform,filter] hover:-translate-y-px hover:brightness-105"
          >
            Sign in to RetailCore
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <p className="mb-0 mt-4 text-xs text-white/55">Next: add more shops and invite your staff from Users &amp; Roles.</p>
        </GlassCard>
      </AuthPhotoShell>
    );
  }

  /* ---------- Wizard ---------- */
  return (
    <AuthPhotoShell
      blurredArt
      compact
      asideFrom="xl"
      topLink={<GlassPillLink href="/login">Already set up? Sign in</GlassPillLink>}
      aside={
        <>
          <span className="w-fit rounded-full border border-sidebar-accent/40 bg-sidebar-accent/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sidebar-accent">
            First-time setup
          </span>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Set up your{" "}
            <span className="bg-gradient-to-r from-sidebar-accent via-brand-5 to-brand-2 bg-clip-text text-transparent">RetailCore</span>
          </h1>
          <p className="m-0 max-w-md text-[15px] leading-relaxed text-white/75">
            The first account is the Super Admin: the business owner, with full access to every business, shop, module, user and report.
          </p>
          <ol aria-label="Setup steps" className="m-0 flex list-none flex-col gap-1 p-0">
            {SETUP_STEPS.map((s, i) => {
              const done = i < step;
              const current = i === step;
              const content = (
                <>
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                      done && "bg-emerald-400 text-sidebar",
                      current && "bg-sidebar-accent text-sidebar",
                      !done && !current && "border-[1.5px] border-white/25 text-white/60",
                    )}
                  >
                    {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
                  </span>
                  <span className="text-left">
                    <span className={cn("block text-sm font-semibold", !done && !current && "text-white/70")}>{s.title}</span>
                    <span className="block text-xs text-white/55">{s.text}</span>
                  </span>
                </>
              );
              const base = "flex w-full items-center gap-3 rounded-xl border px-3 py-2";
              return (
                <li key={s.key} aria-current={current ? "step" : undefined}>
                  {done ? (
                    // Finished steps can be reopened
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      className={cn(base, "border-transparent bg-transparent text-white transition-colors hover:bg-white/5")}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className={cn(base, current ? "border-white/15 bg-white/10 backdrop-blur-md" : "border-transparent")}>{content}</div>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="m-0 text-xs text-white/55">This page appears only once. After setup, new users are created from Users &amp; Roles.</p>
        </>
      }
    >
      <div ref={cardRef} className="flex min-h-0 w-full max-w-2xl scroll-mt-4 lg:max-h-full">
        <GlassCard className="max-w-2xl p-5 sm:p-7 lg:max-h-full lg:overflow-y-auto">
          {/* Progress (also the only step indicator on small screens) */}
          <div className="mb-4 flex flex-col gap-2">
            <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-sidebar-accent">
              Step {step + 1} of {SETUP_STEPS.length} · {SETUP_STEPS[step].title}
            </p>
            <div className="flex gap-1.5" aria-hidden="true">
              {SETUP_STEPS.map((s, i) => (
                <span key={s.key} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= step ? "bg-sidebar-accent" : "bg-white/15")} />
              ))}
            </div>
          </div>

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (step < SETUP_STEPS.length - 1) next();
              else submit();
            }}
            className="flex flex-col gap-4"
          >
            {formError && <GlassMessage tone="error">{formError}</GlassMessage>}

            {step === 0 && (
              <>
                <StepHeading
                  title="Owner account"
                  text="You're the business owner and Super Admin, with access to everything. Fields marked * are required."
                />
                <Group>
                  <GlassTextField {...text("fullName")} dense label="Full name" required autoComplete="name" icon={icon(User)} />
                  <GlassTextField
                    {...text("phone")}
                    dense
                    label="Mobile number"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="077 123 4567"
                    icon={icon(Phone)}
                  />
                  <GlassTextField
                    {...text("email")}
                    dense
                    label="Email address"
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="you@business.lk"
                    icon={icon(Mail)}
                    hint="You'll sign in with this email"
                    className="sm:col-span-2"
                  />
                  <GlassTextField
                    {...text("password")}
                    dense
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    icon={icon(Lock)}
                    trailing={
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                        aria-pressed={showPassword}
                        className="flex size-8 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                      >
                        {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                      </button>
                    }
                  />
                  <GlassTextField
                    {...text("confirmPassword")}
                    dense
                    label="Confirm password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    icon={icon(Lock)}
                  />
                </Group>
                {/* Strength meter + checklist */}
                <div className="flex flex-col gap-2 rounded-xl border border-white/15 bg-white/5 p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-1 gap-1.5" aria-hidden="true">
                      {[0, 1, 2, 3].map((i) => (
                        <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i < score ? STRENGTH[score].bar : "bg-white/15")} />
                      ))}
                    </div>
                    <span className="min-w-16 text-right text-xs font-semibold text-white/80" aria-live="polite">
                      {values.password ? STRENGTH[score].label : "Strength"}
                    </span>
                  </div>
                  <ul className="m-0 grid list-none grid-cols-1 gap-x-4 gap-y-1 p-0 text-xs sm:grid-cols-3">
                    {rules.map((r) => (
                      <li key={r.text} className={cn("flex items-center gap-1.5", r.ok ? "text-emerald-200" : "text-white/55")}>
                        {r.ok ? <Check className="size-3.5" aria-hidden="true" /> : <Circle className="size-3.5" aria-hidden="true" />}
                        {r.text}
                        <span className="sr-only">{r.ok ? "(done)" : "(not yet)"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <StepHeading title="Your business / shop" text="Your first business / shop. You can add more, and your staff, later." />
                <Group>
                  <GlassTextField
                    {...text("businessName")}
                    dense
                    label="Business / shop name"
                    required
                    placeholder="e.g. Ransiri Holdings"
                    icon={icon(Store)}
                    className="sm:col-span-2"
                  />
                  <GlassTextField {...text("address")} dense label="Address" required placeholder="Street, town" icon={icon(MapPin)} className="sm:col-span-2" />
                  <GlassTextField {...text("businessPhone")} dense label="Phone" type="tel" placeholder="Optional" icon={icon(Phone)} />
                  <GlassTextField {...text("registrationNo")} dense label="Registration no." placeholder="Optional, e.g. PV 12345" icon={icon(IdCard)} />
                  <GlassSelect
                    id="currency"
                    name="currency"
                    label="Currency"
                    required
                    dense
                    value={values.currency}
                    error={errors.currency}
                    options={CURRENCIES}
                    onChange={(e) => set("currency", e.target.value)}
                    className="sm:col-span-2"
                  />
                  <GlassTextField {...text("openingTime")} dense label="Opening time" type="time" required icon={icon(Clock)} className="[color-scheme:dark]" />
                  <GlassTextField {...text("closingTime")} dense label="Closing time" type="time" required icon={icon(Clock)} className="[color-scheme:dark]" />
                </Group>
              </>
            )}

            {step === 2 && (
              <>
                <StepHeading title="Review and create" text="Check the details. Use Edit to change anything." />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Summary
                    title="Owner"
                    onEdit={() => goTo(0)}
                    rows={[
                      ["Name", values.fullName],
                      ["Email", values.email],
                      ["Mobile", values.phone],
                    ]}
                  />
                  <Summary
                    title="Business / shop"
                    onEdit={() => goTo(1)}
                    rows={[
                      ["Name", values.businessName],
                      ["Address", values.address],
                      ["Phone", values.businessPhone || "—"],
                      ["Reg. no.", values.registrationNo || "—"],
                      ["Currency", values.currency],
                      ["Hours", `${values.openingTime}–${values.closingTime}`],
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <GlassCheck checked={values.twoFactor} onChange={(v) => set("twoFactor", v)}>
                    <span className="font-medium">Turn on two-step verification by SMS</span>{" "}
                    <span className="text-white/60">(recommended: a code is sent to {values.phone || "your mobile"} at sign-in)</span>
                  </GlassCheck>
                  <GlassCheck id="agreed" checked={values.agreed} onChange={(v) => set("agreed", v)} error={errors.agreed}>
                    I understand this account has full access to every business, shop and report, and its actions are recorded in the audit log.
                  </GlassCheck>
                </div>
              </>
            )}

            {/* Navigation */}
            <div className="flex flex-col-reverse gap-3 border-t border-white/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => goTo(step - 1)}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Back
                </button>
              ) : (
                <Link href="/login" className="text-center text-sm font-medium text-white/70 no-underline hover:text-white sm:text-left">
                  Already set up? Sign in
                </Link>
              )}
              <GoldButton type="submit" busy={busy} busyLabel="Creating your system…" className="h-11 px-7 sm:min-w-52">
                {step < SETUP_STEPS.length - 1 ? (
                  <>
                    Continue
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                ) : (
                  "Create account & finish"
                )}
              </GoldButton>
            </div>
          </form>
        </GlassCard>
      </div>
    </AuthPhotoShell>
  );
}

function StepHeading({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="m-0 text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
      <p className="m-0 mt-1 text-[13px] text-white/70">{text}</p>
    </div>
  );
}

/** A titled block of fields in a 2-column grid. */
function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col border-0 p-0">
      {title && <legend className="mb-2 p-0 text-sm font-semibold text-sidebar-accent">{title}</legend>}
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/** Review block with an Edit button that jumps back to that step. */
function Summary({ title, rows, onEdit }: { title: string; rows: [string, string][]; onEdit: () => void }) {
  return (
    <section className="min-w-0 rounded-xl border border-white/15 bg-white/5 p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="m-0 text-sm font-semibold text-sidebar-accent">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-transparent px-2.5 py-1 text-xs font-medium text-white/85 transition-colors hover:bg-white/10"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
          Edit <span className="sr-only">{title}</span>
        </button>
      </div>
      <dl className="m-0 flex flex-col gap-1 text-[13px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-w-0 justify-between gap-3">
            <dt className="shrink-0 text-white/55">{label}</dt>
            <dd className="m-0 min-w-0 text-right font-medium [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Large glass checkbox row. */
function GlassCheck({
  id,
  checked,
  onChange,
  error,
  children,
}: {
  id?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-[13px] leading-snug text-white/90 transition-colors",
          checked ? "border-sidebar-accent/60 bg-sidebar-accent/10" : "border-white/15 bg-white/5 hover:bg-white/10",
          error && "border-red-300/70",
        )}
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error && id ? `${id}-error` : undefined}
          className="mt-0.5 size-4 shrink-0 accent-sidebar-accent"
        />
        <span>{children}</span>
      </label>
      {error && (
        <p id={id ? `${id}-error` : undefined} className="m-0 text-xs font-medium text-red-200">
          {error}
        </p>
      )}
    </div>
  );
}
