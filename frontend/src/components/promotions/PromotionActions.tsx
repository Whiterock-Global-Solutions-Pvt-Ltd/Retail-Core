"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { deletePromotion, setPromotionStatus } from "@/lib/promotions/actions";
import type { PromotionSavedStatus } from "@/types/index";

/**
 * Delete with a confirm step. Disabled once the promotion has been used at the till.
 * - variant "icon": the small red bin used in the table
 * - variant "button": a full button, used on the promotion page
 */
export function DeletePromotionButton({
  id,
  name,
  uses,
  variant = "icon",
  redirectTo,
}: {
  id: string;
  name: string;
  uses: number;
  variant?: "icon" | "button";
  redirectTo?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const locked = uses > 0;
  const title = locked ? "Used promotions are kept for reports — set them to Inactive instead" : `Delete ${name}`;

  const handleClick = () => {
    if (locked) return;
    if (!window.confirm(`Delete "${name}"? This can't be undone.`)) return;
    startTransition(async () => {
      const result = await deletePromotion(id);
      if (!result.ok) {
        window.alert(result.error);
        return;
      }
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  };

  if (variant === "button") {
    return (
      <Button variant="secondary" onClick={handleClick} disabled={locked || pending} title={title}>
        <span className="text-red-700">{pending ? "Deleting…" : "Delete"}</span>
      </Button>
    );
  }

  return (
    <button
      type="button"
      aria-label={title}
      title={title}
      onClick={handleClick}
      disabled={locked || pending}
      className="ml-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
      </svg>
    </button>
  );
}

/** Activate / Deactivate (or Publish a draft) from the promotion page. */
export function PromotionStatusButton({ id, status }: { id: string; status: PromotionSavedStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next: PromotionSavedStatus = status === "Active" ? "Inactive" : "Active";
  const label = status === "Active" ? "Deactivate" : status === "Draft" ? "Publish" : "Activate";

  return (
    <Button
      variant="secondary"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setPromotionStatus(id, next);
          if (!result.ok) window.alert(result.error);
          router.refresh();
        })
      }
    >
      {pending ? "Saving…" : label}
    </Button>
  );
}