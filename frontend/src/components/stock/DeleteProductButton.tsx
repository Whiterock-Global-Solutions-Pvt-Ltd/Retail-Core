"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { deleteProduct } from "@/lib/stock-actions";

/**
 * Delete a product with a confirm step. Disabled while the product still has stock.
 * - variant "icon": the small red bin used in the table
 * - variant "button": a full button, used on the product page
 */
export function DeleteProductButton({
  id,
  name,
  quantity,
  variant = "icon",
  redirectTo,
}: {
  id: string;
  name: string;
  quantity: number;
  variant?: "icon" | "button";
  redirectTo?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const locked = quantity > 0;
  const title = locked ? "Products with stock can't be deleted — set them to Inactive instead" : `Delete ${name}`;

  const handleClick = () => {
    if (locked) return;
    if (!window.confirm(`Delete "${name}"? Its barcodes are removed too. Movement history is kept.`)) return;
    startTransition(async () => {
      const result = await deleteProduct(id);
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