/** Grey placeholder blocks shown while a details or edit page is loading. */
export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex animate-pulse flex-col gap-5">
      <div className="h-9 w-64 rounded-lg bg-gray-200" />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-80 rounded-xl border border-line bg-surface" />
        <div className="h-40 rounded-xl border border-line bg-surface" />
      </div>
    </div>
  );
}