"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Check, Circle } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { FormSection } from "@/components/forms/FormLayout";
import { Checkbox, FileUploadField, TextField } from "@/components/forms/Fields";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Owner account", text: "Your login and contact details" },
  { title: "First business", text: "Name, registration and currency" },
  { title: "First shop", text: "You can add more shops and staff later" },
];

function checkPassword(pw: string, confirm: string) {
  return [
    { text: "At least 10 characters", ok: pw.length >= 10 },
    { text: "An upper-case letter", ok: /[A-Z]/.test(pw) },
    { text: "A number", ok: /\d/.test(pw) },
    { text: "A symbol (e.g. ! @ #)", ok: /[^A-Za-z0-9]/.test(pw) },
    { text: "Passwords match", ok: pw.length > 0 && pw === confirm },
  ];
}

const STRENGTH = [
  { label: "Too weak", bar: "bg-red-600", text: "text-red-700" },
  { label: "Weak", bar: "bg-red-600", text: "text-red-700" },
  { label: "Fair", bar: "bg-amber-500", text: "text-amber-700" },
  { label: "Good", bar: "bg-green-600", text: "text-green-700" },
  { label: "Strong", bar: "bg-green-600", text: "text-green-700" },
];

/** First-run setup: creates the Super Admin (business owner) account. */
export default function SetupPage() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agreed, setAgreed] = useState(false);

  const rules = checkPassword(pw, confirm);
  const score = rules.slice(0, 4).filter((r) => r.ok).length;
  const strength = STRENGTH[score];
  const canSubmit = rules.every((r) => r.ok) && agreed;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    // TODO: POST /api/setup/super-admin/ — the backend must refuse this once a Super Admin exists.
    router.push("/dashboard");
  }

  return (
    <AuthLayout
      side={
        <>
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-bold leading-tight">Set up your RetailCore system</h1>
            <p className="leading-relaxed text-sidebar-text">
              The first account is the Super Admin — the business owner, with full access to every business, shop, module, user and report.
            </p>
          </div>
          <ol aria-label="Setup steps" className="flex flex-col gap-1">
            {STEPS.map((s, i) => (
              <li key={s.title} aria-current={i === 0 ? "step" : undefined} className={cn("flex items-start gap-3.5 rounded-xl p-3.5", i === 0 && "bg-white/10 ring-1 ring-inset ring-white/10")}>
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
                    i === 0 ? "bg-sidebar-accent text-sidebar" : "border-[1.5px] border-white/20 text-sidebar-text",
                  )}
                >
                  {i + 1}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{s.title}</span>
                  <span className="mt-0.5 block text-[13px] text-sidebar-muted">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-auto text-[13px] text-sidebar-muted">
            This page appears only once. After setup, new users are created from Users &amp; Roles.
          </p>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex w-full max-w-3xl flex-col gap-5">
        <div>
          <p className="text-[13px] font-semibold text-brand">Step 1 of 3</p>
          <h2 className="mt-1 text-2xl font-bold">Create Super Admin account</h2>
          <p className="mt-1 text-sm text-muted">Fields marked * are required.</p>
        </div>

        <FormSection title="Owner details">
          <TextField label="Full name" name="full_name" required full />
          <TextField label="Email address" name="email" type="email" required />
          <TextField label="Phone number" name="phone" type="tel" required placeholder="07X XXX XXXX" />
          <TextField label="NIC / passport number" name="nic" />
          <FileUploadField label="Profile photo" accept="image/*" hint="PNG or JPG · up to 5 MB" />
        </FormSection>

        <FormSection title="Login details">
          <TextField label="Username" name="username" required full autoComplete="username" />
          <TextField label="Password" type="password" required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <TextField label="Confirm password" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <div className="col-span-full flex flex-col gap-2.5">
            <div className="flex gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < score ? strength.bar : "bg-gray-200")} />
              ))}
            </div>
            <p className={cn("text-[13px] font-semibold", strength.text)} aria-live="polite">
              Password strength: {strength.label}
            </p>
            <ul className="grid gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-2">
              {rules.map((r) => (
                <li key={r.text} className={cn("flex items-center gap-2", r.ok ? "text-green-700" : "text-muted")}>
                  {r.ok ? <Check className="size-4" aria-hidden="true" /> : <Circle className="size-4 text-gray-400" aria-hidden="true" />}
                  {r.text}
                  <span className="sr-only">{r.ok ? "(done)" : "(not yet)"}</span>
                </li>
              ))}
            </ul>
          </div>
        </FormSection>

        <FormSection title="Security" columns={1}>
          <Checkbox label="Turn on two-step verification by SMS for this account (recommended)" name="two_factor" defaultChecked />
          <Checkbox
            label="I understand this account has full access to every business, shop and report, and its actions are recorded in the audit log"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
        </FormSection>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] text-muted">
            Already set up?{" "}
            <Link href="/login" className="font-semibold text-brand">
              Sign in
            </Link>
          </span>
          <Button type="submit" size="lg" disabled={!canSubmit}>
            Create account &amp; continue
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
