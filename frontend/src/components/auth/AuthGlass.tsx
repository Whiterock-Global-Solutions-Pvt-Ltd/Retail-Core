import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

import { LogoMark } from "@/components/ui/Logo";
/*
 * Shared look for the sign-in pages: full-screen photo, maroon tint, frosted glass card.
 * Background: a plain maroon gradient. The login page shows public/login-art.svg (flat illustration drawn for this app).
 * Swap the file for a photo of your own shop to personalise it.
 */

// Full class names so Tailwind keeps them
const ASIDE_FROM = {
  lg: { aside: "lg:flex", row: "lg:flex-row lg:justify-between lg:gap-16", footer: "lg:text-left" },
  xl: { aside: "xl:flex", row: "xl:flex-row xl:justify-between xl:gap-16", footer: "xl:text-left" },
};

/**
 * Photo background with the logo bar on top. `aside` sits on the left on wide screens; the card goes on the right.
 * `asideFrom`: screen size where the aside appears (use "xl" when the card is wide).
 * `compact`: fit exactly one screen on laptops and up (no footer, tighter spacing; the card scrolls inside if it must).
 * `blurredArt`: show the animated shop illustration large and softly blurred behind the page (for screens without the clear one).
 */
export function AuthPhotoShell({
  aside,
  children,
  topLink,
  asideFrom = "lg",
  compact = false,
  blurredArt = false,
}: {
  aside?: ReactNode;
  children: ReactNode;
  topLink?: ReactNode;
  asideFrom?: "lg" | "xl";
  compact?: boolean;
  blurredArt?: boolean;
}) {
  const bp = ASIDE_FROM[asideFrom];
  return (
    <div className={cn("relative isolate flex min-h-screen overflow-hidden bg-sidebar text-white", compact && "lg:h-dvh lg:min-h-0")}>
      {/* Solid brand background: a smooth maroon gradient with one soft gold glow (the picture sits on the login page itself) */}
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-gradient-to-br from-sidebar via-sidebar to-sidebar-2" />
      <div aria-hidden="true" className="absolute -right-40 -top-40 -z-10 size-[640px] rounded-full bg-brand-2/10 blur-3xl" />
      {blurredArt && (
        // The same animated illustration as the login page, large and soft: colour and gentle movement, no detail
        // eslint-disable-next-line @next/next/no-img-element -- a local animated SVG; next/image adds nothing here
        <img
          src="/login-art.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[min(1500px,115vw)] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-25 blur-3xl"
        />
      )}

      <div className={cn("mx-auto flex w-full max-w-7xl flex-col px-5 sm:px-10", compact ? "min-h-0 py-4 sm:py-5" : "py-6 sm:py-8")}>
        <header className="flex shrink-0 items-center justify-between">
          <Link href="/login" className="flex items-center gap-2.5 text-white no-underline">
            <LogoMark className="size-10" />
            <span className="text-xl font-bold tracking-tight">RetailCore</span>
          </Link>
          {topLink}
        </header>

        <main
          className={cn(
            "flex flex-1 flex-col items-center justify-center gap-10",
            compact ? "min-h-0 py-4" : "py-10",
            aside && bp.row,
          )}
        >
          {aside && (
            <section className={cn("hidden max-w-xl animate-fade-in flex-col", compact ? "gap-4" : "gap-6", bp.aside)}>{aside}</section>
          )}
          {children}
        </main>

        {!compact && (
          <footer className={cn("text-center text-xs text-white/50", aside && bp.footer)}>© RetailCore · All your shops, one system</footer>
        )}
      </div>
    </div>
  );
}

/** Frosted glass card. */
export function GlassCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "w-full max-w-md animate-fade-in rounded-3xl border border-white/20 bg-white/10 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9",
        className,
      )}
    >
      {children}
    </section>
  );
}

/**
 * Complete glass text field: label, optional icon, input, hint and error message.
 * The input gets aria-invalid / aria-describedby so screen readers announce the error.
 */
export function GlassTextField({
  id,
  label,
  icon,
  error,
  hint,
  required,
  trailing,
  className,
  dense = false,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  icon?: ReactNode;
  error?: string;
  hint?: string;
  trailing?: ReactNode;
  /** Shorter input and smaller label, for screens that must fit in one view. */
  dense?: boolean;
}) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex min-w-0 flex-col", dense ? "gap-1" : "gap-1.5", className)}>
      <label htmlFor={id} className={cn("font-medium text-white/85", dense ? "text-xs" : "text-[13px]")}>
        {label}
        {required && <span className="ml-0.5 text-sidebar-accent" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/60">{icon}</span>}
        <input
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            glassInputClass,
            dense && "h-10 rounded-lg text-sm",
            !icon && "pl-4",
            trailing && "pr-12",
            error && "border-red-300/70 focus:border-red-300 focus:ring-red-400/20",
          )}
          {...props}
        />
        {trailing && <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</span>}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="m-0 text-xs text-white/55">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="m-0 flex items-start gap-1.5 text-xs font-medium text-red-200">
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

/** Glass dropdown in the same style as GlassTextField. */
export function GlassSelect({
  id,
  label,
  options,
  error,
  required,
  className,
  dense = false,
  ...props
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  error?: string;
  dense?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col", dense ? "gap-1" : "gap-1.5", className)}>
      <label htmlFor={id} className={cn("font-medium text-white/85", dense ? "text-xs" : "text-[13px]")}>
        {label}
        {required && <span className="ml-0.5 text-sidebar-accent" aria-hidden="true">*</span>}
      </label>
      <select
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(glassInputClass, "appearance-none pl-4 pr-10", dense && "h-10 rounded-lg text-sm")}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='white' stroke-opacity='.7' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 14px center",
        }}
        {...props}
      >
        {options.map((o) => (
          // Native option lists ignore the glass styling, so give them readable dark-on-light colours.
          <option key={o.value} value={o.value} className="bg-surface text-ink">
            {o.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-error`} className="m-0 flex items-start gap-1.5 text-xs font-medium text-red-200">
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

/** Pill-shaped glass link, e.g. "First time? Set up" in the top bar. */
export function GlassPillLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="hidden rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-white no-underline backdrop-blur-md transition-colors hover:bg-white/20 sm:inline-flex"
    >
      {children}
    </Link>
  );
}

export const glassInputClass =
  "h-12 w-full rounded-xl border border-white/20 bg-white/10 pl-11 pr-4 text-[15px] text-white outline-none transition-[border-color,box-shadow,background-color] placeholder:text-white/40 focus:border-sidebar-accent focus:bg-white/15 focus:ring-4 focus:ring-sidebar-accent/20 focus-visible:outline-none";

/** Label + glass input with an icon on the left and an optional button on the right. */
export function GlassField({
  id,
  label,
  icon,
  trailing,
  children,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-white/85">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/60">{icon}</span>
        {children}
        {trailing && <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</span>}
      </div>
    </div>
  );
}

/** Gold submit button with a spinner while `busy`. */
export function GoldButton({ busy, busyLabel, children, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean; busyLabel?: string }) {
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className={cn(
        "flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sidebar-accent to-brand-5 text-[15px] font-bold text-sidebar shadow-lg shadow-black/30 transition-[box-shadow,transform,filter] hover:-translate-y-px hover:brightness-105 hover:shadow-xl disabled:cursor-wait disabled:opacity-80",
        className,
      )}
    >
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {busy && busyLabel ? busyLabel : children}
    </button>
  );
}

/** Red (error) or green (success) message on glass. */
export function GlassMessage({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "m-0 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm",
        tone === "error" ? "border-red-300/40 bg-red-500/20 text-red-50" : "border-emerald-300/40 bg-emerald-500/20 text-emerald-50",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
