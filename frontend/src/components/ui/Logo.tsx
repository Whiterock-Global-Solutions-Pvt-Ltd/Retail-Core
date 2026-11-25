import { cn } from "@/lib/utils";

/**
 * The RetailCore mark: a shop with a scalloped awning (retail) and a gold dot at its centre (core).
 * Same drawing as src/app/icon.svg (the browser tab icon). Size it with className, e.g. "size-9".
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("shrink-0 drop-shadow-md", className)}>
      <defs>
        <linearGradient id="rc-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8b84a" />
          <stop offset="1" stopColor="#c9972b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#rc-logo-bg)" />
      <path d="M15 13h34l5 11H10z" fill="#7a1f2b" />
      <path d="M10 24a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0z" fill="#7a1f2b" />
      <path d="M21 24a5.5 5.5 0 0 0 11 0" fill="#5e1520" />
      <path d="M43 24a5.5 5.5 0 0 0 11 0" fill="#5e1520" />
      <rect x="15" y="31" width="34" height="21" rx="3" fill="#7a1f2b" />
      <circle cx="32" cy="41.5" r="5.5" fill="#fbf3e4" />
      <circle cx="32" cy="41.5" r="2.5" fill="#e0a526" />
    </svg>
  );
}
