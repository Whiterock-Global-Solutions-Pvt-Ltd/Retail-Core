"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, KeyRound, ShieldCheck, User, UserCog } from "lucide-react";
import { AuthPhotoShell, GlassCard, GlassField, GlassMessage, GoldButton, glassInputClass } from "@/components/auth/AuthGlass";
import { requestPasswordReset } from "@/lib/auth/actions";

/**
 * Forgot password. Accounts are managed by an administrator, so this sends them a reset request;
 * they set a temporary password (Users & Roles → user → Reset password) and give it to the person.
 */
export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const identifier = String(new FormData(e.currentTarget).get("identifier") ?? "");
    setBusy(true);
    try {
      const result = await requestPasswordReset(identifier);
      if (result.ok) setSent(true);
      else setError(result.error);
    } catch {
      setError("Couldn't send the request. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthPhotoShell blurredArt>
      <GlassCard>
        <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-sidebar-accent/15 text-sidebar-accent">
          {sent ? <ShieldCheck className="size-6" aria-hidden="true" /> : <KeyRound className="size-6" aria-hidden="true" />}
        </span>

        {sent ? (
          <div className="flex flex-col gap-5">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Request sent</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-white/75">
                If that account exists, your administrator has been asked to reset your password.
              </p>
            </div>
            <ol className="m-0 flex list-none flex-col gap-3 p-0 text-sm text-white/85">
              <Step n={1}>Your administrator sets a temporary password for you.</Step>
              <Step n={2}>They give it to you in person or by phone. It is never emailed.</Step>
              <Step n={3}>Sign in with it, then choose a new password straight away.</Step>
            </ol>
            <Link
              href="/login"
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sidebar-accent to-brand-5 text-[15px] font-bold text-sidebar no-underline shadow-lg shadow-black/30 transition-[transform,filter] hover:-translate-y-px hover:brightness-105"
            >
              Back to sign in
            </Link>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="border-0 bg-transparent text-sm font-medium text-white/70 hover:text-white"
            >
              Used the wrong username? Send again
            </button>
          </div>
        ) : (
          <>
            <div className="mb-7">
              <h1 className="text-3xl font-bold tracking-tight">Forgot password?</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-white/75">
                Enter your username or email and we&apos;ll ask your administrator to reset it.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
              {error && <GlassMessage tone="error">{error}</GlassMessage>}

              <GlassField id="identifier" label="Username or email" icon={<User className="size-[18px]" aria-hidden="true" />}>
                <input
                  id="identifier"
                  name="identifier"
                  autoComplete="username"
                  placeholder="you@business.lk"
                  maxLength={150}
                  className={glassInputClass}
                  autoFocus
                />
              </GlassField>

              <GoldButton type="submit" busy={busy} busyLabel="Sending…">
                Send reset request
              </GoldButton>
            </form>

            <p className="mb-0 mt-6 flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-3 text-xs leading-relaxed text-white/70">
              <UserCog className="mt-0.5 size-4 shrink-0 text-sidebar-accent" aria-hidden="true" />
              In a hurry? Ask your manager or administrator directly. They can reset it from Users &amp; Roles.
            </p>
          </>
        )}

        {!sent && (
          <div className="mt-7 border-t border-white/15 pt-5">
            <Link href="/login" className="flex items-center justify-center gap-1.5 text-sm font-medium text-white/80 no-underline hover:text-white">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        )}
      </GlassCard>
    </AuthPhotoShell>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-bold text-sidebar">
        {n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}
