"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/**
 * A filter form that applies itself: any change updates the URL (and so the report) straight away,
 * so there's no "View report" button. The filters stay in the URL, so reports can be bookmarked and shared.
 */
export function AutoApplyForm({ action, className, children }: { action: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const apply = (form: HTMLFormElement) => {
    const query = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string") query.append(key, value);
    });
    router.push(`${action}?${query}`, { scroll: false });
  };
  return (
    <form
      method="get"
      action={action}
      className={className}
      onChange={(e) => apply(e.currentTarget)}
      onSubmit={(e) => {
        e.preventDefault();
        apply(e.currentTarget);
      }}
    >
      {children}
    </form>
  );
}
