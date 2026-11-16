"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { deleteSalesRecord } from "@/lib/sales-actions";
import type { Status } from "@/types";

/** Delete button for the sales record page. Approved records can't be deleted. */
export function DeleteSalesButton({ id, status, redirectTo = "/sales" }: { id: string; status: Status; redirectTo?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (status === "Approved") return null;

  const handleClick = () => {
    if (!window.confirm(`Delete ${id}? This can't be undone.`)) return;
    setError(null);
    startTransition(async () => {
      try {
        await deleteSalesRecord(id);
        router.push(redirectTo);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't delete the record. Try again.");
      }
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="danger" onClick={handleClick} disabled={pending}>
        {pending ? "Deleting…" : "Delete"}
      </Button>
      {error && <p role="alert" className="m-0 text-xs text-red-700">{error}</p>}
    </div>
  );
}
