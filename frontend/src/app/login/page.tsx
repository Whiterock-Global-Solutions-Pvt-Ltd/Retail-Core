"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BarChart3, Boxes, Eye, EyeOff, Lock, ShieldCheck, ShoppingCart, User, Users } from "lucide-react";
import { resetAttentionDialog } from "@/components/layout/AttentionDialog";
import {
  AuthPhotoShell,
  GlassCard,
  GlassField,
  GlassMessage,
  GlassPillLink,
  GoldButton,
  glassInputClass,
} from "@/components/auth/AuthGlass";

const FEATURES = [
  { icon: ShoppingCart, label: "Sales" },
  { icon: Boxes, label: "Stock" },
  { icon: Users, label: "Staff" },
  { icon: BarChart3, label: "Reports" },
];

/** Full-screen photo sign-in. Look and background are shared with Forgot password (components/auth/AuthGlass). */
export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    // TODO: POST /api/auth/token/ (JWT) with { username, password }, store the token in an httpOnly cookie.
    if (!form.get("username") || !form.get("password")) {
      setError("Enter your username and password.");
      return;
    }
    setSubmitting(true);
    // Show the "Needs your attention" pop-up again after each sign-in.
    resetAttentionDialog();
    router.push("/dashboard");
  }

  return (
    <AuthPhotoShell
      topLink={<GlassPillLink href="/setup">First time? Set up</GlassPillLink>}
      aside={
        <>
          <span className="w-fit rounded-full border border-sidebar-accent/40 bg-sidebar-accent/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sidebar-accent">
            Retail management
          </span>
          <h1 className="text-5xl font-bold leading-[1.1] tracking-tight xl:text-6xl">
            Every business,
            <br />
            every branch,
            <br />
            <span className="bg-gradient-to-r from-sidebar-accent via-brand-5 to-brand-2 bg-clip-text text-transparent">one place.</span>
          </h1>
          <p className="max-w-md text-lg leading-relaxed text-white/75">
            Sales, stock, expenses, staff and reports across all your shops, with access set by role.
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
            {FEATURES.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-medium backdrop-blur-md"
              >
                <Icon className="size-4 text-sidebar-accent" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </>
      }
    >
      <GlassCard>
        <div className="mb-7">
          <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
          <p className="mt-1.5 text-sm text-white/70">Sign in with the account your administrator created for you.</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {error && <GlassMessage tone="error">{error}</GlassMessage>}

          <GlassField id="username" label="Username or email" icon={<User className="size-[18px]" aria-hidden="true" />}>
            <input id="username" name="username" autoComplete="username" placeholder="you@business.lk" className={glassInputClass} autoFocus />
          </GlassField>

          <GlassField
            id="password"
            label="Password"
            icon={<Lock className="size-[18px]" aria-hidden="true" />}
            trailing={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="flex size-9 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            }
          >
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className={`${glassInputClass} pr-12`}
            />
          </GlassField>

          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-white/80">
              <input type="checkbox" name="remember" className="size-4 accent-sidebar-accent" />
              Remember me
            </label>
            <Link href="/forgot-password" className="text-sm font-medium text-sidebar-accent hover:underline">
              Forgot password?
            </Link>
          </div>

          <GoldButton type="submit" busy={submitting} busyLabel="Signing in…" className="mt-1">
            Sign in
          </GoldButton>
        </form>

        <div className="mt-7 flex flex-col gap-3 border-t border-white/15 pt-5">
          <p className="m-0 text-center text-sm text-white/70 sm:hidden">
            First time here?{" "}
            <Link href="/setup" className="font-semibold text-sidebar-accent">
              Set up the Super Admin
            </Link>
          </p>
          <p className="m-0 flex items-center justify-center gap-1.5 text-xs text-white/60">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            Passwords are stored securely hashed and never shown.
          </p>
        </div>
      </GlassCard>
    </AuthPhotoShell>
  );
}
