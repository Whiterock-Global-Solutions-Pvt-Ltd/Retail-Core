"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, ConfirmDialog, Modal, TextAreaField } from "@/components";
import { deleteSalesRecord, voidSalesRecord } from "@/lib/sales/actions";
import type { SalesStatus } from "@/types";

/**
 * Drafts: "Delete draft" (with a confirm).
 * Saved records: "Void" with a reason — stock goes back and the record stays in the history.
 * Void records: nothing.
 */
export function DeleteSalesButton({
  id,
  status,
  redirectTo = "/sales",
}: {
  id: string;
  status: SalesStatus;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (status === "Void") return null;

  const run = (action: () => Promise<{ ok: boolean; error?: string }>, after: () => void) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return setError(result.error ?? "Something went wrong. Try again.");
      after();
    });
  };

  if (status === "Draft") {
    return (
      <div className="flex flex-col items-end gap-1">
        <Button variant="danger" onClick={() => setOpen(true)} disabled={pending}>
          {pending ? "Deleting…" : "Delete draft"}
        </Button>
        {error && (
          <p role="alert" className="m-0 text-xs text-red-700">
            {error}
          </p>
        )}
        <ConfirmDialog
          open={open}
          onClose={() => setOpen(false)}
          onConfirm={() => run(() => deleteSalesRecord(id), () => router.push(redirectTo))}
          title={`Delete ${id}?`}
          message="This draft hasn't been saved yet, so nothing else changes. This can't be undone."
          confirmLabel="Delete draft"
          danger
        />
      </div>
    );
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)} disabled={pending}>
        Void
      </Button>
      {open && (
        <Modal
          open
          onClose={() => setOpen(false)}
          title={`Void ${id}?`}
          description="The record stays in the history marked Void, stops counting in totals, and any items go back into stock."
          footer={
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={pending || reason.trim().length < 3}
                onClick={() =>
                  run(
                    () => voidSalesRecord(id, reason),
                    () => {
                      setOpen(false);
                      setReason("");
                      router.refresh();
                    },
                  )
                }
              >
                {pending ? "Voiding…" : "Void record"}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            {error && <Alert tone="danger">{error}</Alert>}
            <TextAreaField
              label="Reason"
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Entered twice by mistake"
            />
          </div>
        </Modal>
      )}
    </>
  );
}