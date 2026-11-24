import { DetailPageSkeleton } from "./Skeleton";

/** Placeholder shown while a details or edit page is loading. Kept for existing callers. */
export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return <DetailPageSkeleton label={label} />;
}
