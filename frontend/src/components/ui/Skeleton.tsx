import { cn } from "@/lib/utils";

/*
 * Loading placeholders shaped like the real page, with a warm shimmer (see `.skeleton` in globals.css).
 * Plain markup, no "use client", so they work as Suspense fallbacks and in loading.tsx.
 */

/** One shimmering block. Size it with className, e.g. "h-4 w-32". */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton rounded-md", className)} />;
}

/** White card shell used by the page skeletons. */
function SkeletonCard({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-4 rounded-xl border border-line/70 bg-surface p-5 shadow-card", className)}>
      {children}
    </div>
  );
}

/** Tab row like the section navs (Promotions / Promotion performance, etc.), with a button space on the right. */
function TabsSkeleton({ action = true }: { action?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-line pb-2">
      <div className="flex gap-5 pb-1">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-32" />
      </div>
      {action && <Skeleton className="h-10 w-36 rounded-lg" />}
    </div>
  );
}

/** Filters + table header + rows, laid out as cards on narrow screens like the real tables. */
export function TableSkeleton({ rows = 6, filters = 4 }: { rows?: number; filters?: number }) {
  return (
    <SkeletonCard>
      <div className="flex flex-wrap items-end gap-3 border-b border-line pb-4">
        {Array.from({ length: filters }, (_, i) => (
          <div key={i} className={cn("flex flex-col gap-1.5", i === 0 ? "min-w-[200px] flex-1" : "w-36")}>
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ))}
      </div>

      {/* Wide screens: header + rows */}
      <div className="hidden flex-col xl:flex">
        <Skeleton className="h-10 w-full rounded-lg" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-6 border-b border-line/60 py-4 last:border-b-0">
            <div className="flex w-1/4 flex-col gap-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-4 w-1/6" />
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <div className="ml-auto flex gap-1.5">
              <Skeleton className="size-9 rounded-lg" />
              <Skeleton className="size-9 rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      {/* Narrower screens: cards */}
      <div className="flex flex-col xl:hidden">
        {Array.from({ length: Math.min(rows, 4) }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 border-b border-line/60 py-4 last:border-b-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="size-9 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }, (_, j) => (
                <div key={j} className="flex flex-col gap-1.5">
                  <Skeleton className="h-2.5 w-12" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1">
        <Skeleton className="h-4 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20 rounded-lg" />
          <Skeleton className="h-9 w-16 rounded-lg" />
        </div>
      </div>
    </SkeletonCard>
  );
}

/** List page: section tabs + a table card. */
export function ListPageSkeleton({ label = "Loading", tabs = true }: { label?: string; tabs?: boolean }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      {tabs && <TabsSkeleton />}
      <TableSkeleton />
      <span className="sr-only">{label}…</span>
    </div>
  );
}

/** Details page: title, main card with label/value rows, narrow side card. */
export function DetailPageSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-24 rounded-lg" />
          <Skeleton className="h-10 w-24 rounded-lg" />
        </div>
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          <SkeletonCard>
            <Skeleton className="h-5 w-40" />
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ))}
            </div>
          </SkeletonCard>
          <SkeletonCard>
            <Skeleton className="h-5 w-32" />
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </SkeletonCard>
        </div>
        <SkeletonCard>
          <Skeleton className="h-5 w-28" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3.5 w-24" />
            </div>
          ))}
        </SkeletonCard>
      </div>
      <span className="sr-only">{label}…</span>
    </div>
  );
}

/** Create / edit form: title, sections of fields, save bar. */
export function FormPageSkeleton({ label = "Loading form" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {Array.from({ length: 2 }, (_, s) => (
        <SkeletonCard key={s}>
          <Skeleton className="h-5 w-36" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: s === 0 ? 4 : 2 }, (_, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </SkeletonCard>
      ))}
      <div className="flex justify-end gap-2.5">
        <Skeleton className="h-11 w-24 rounded-lg" />
        <Skeleton className="h-11 w-32 rounded-lg" />
      </div>
      <span className="sr-only">{label}…</span>
    </div>
  );
}

/** Dashboard: greeting, row of stat tiles, two panels. */
export function DashboardSkeleton({ label = "Loading dashboard" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonCard key={i} className="gap-2.5 p-4">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-3 w-20" />
          </SkeletonCard>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <SkeletonCard className="h-72">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="w-full flex-1 rounded-lg" />
        </SkeletonCard>
        <SkeletonCard className="h-72">
          <Skeleton className="h-5 w-40" />
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </SkeletonCard>
      </div>
      <span className="sr-only">{label}…</span>
    </div>
  );
}
