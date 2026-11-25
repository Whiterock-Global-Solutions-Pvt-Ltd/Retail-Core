"use client";

import { Download, FileText } from "lucide-react";
import { Badge, Button, EmptyState, KeyValueList, Modal } from "@/components";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ExpenseRow } from "@/lib/expenses";

import { Can } from "@/components/providers/AppProvider";
/** "Doc view": the expense's receipt and documents, plus the manager's comment. */
export function ExpenseDocsModal({ expense, onClose }: { expense: ExpenseRow; onClose: () => void }) {
  return (
    <Modal
      open
      onClose={onClose}
      title={`${expense.id} documents`}
      description={`${expense.category} · ${formatCurrency(expense.amount)} · ${formatDate(expense.date)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Can area="expenses.list" action="edit"><Button href={`/expenses/${expense.id}/edit`}>Edit expense</Button></Can>
        </>
      }
    >
      <KeyValueList
        items={[
          { label: "Business / Shop", value: expense.shop },
          { label: "Paid to", value: expense.paidTo },
          { label: "Invoice number", value: expense.invoiceNumber ?? "—" },
          { label: "Submitted by", value: expense.submittedBy },
        ]}
      />

      {expense.attachments.length > 0 ? (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
          {expense.attachments.map((a) => (
            <li key={a.name} className="flex items-center gap-3 px-3.5 py-3 text-sm">
              <FileText className="size-5 shrink-0 text-muted" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{a.name}</p>
                <p className="text-xs text-muted">{a.sizeKb < 1024 ? `${a.sizeKb} KB` : `${(a.sizeKb / 1024).toFixed(1)} MB`}</p>
              </div>
              <Badge tone={a.kind === "Receipt" ? "info" : "neutral"}>{a.kind}</Badge>
              {/* TODO: open the file URL from the API */}
              <Button variant="ghost" size="sm" icon={<Download className="size-4" aria-hidden="true" />} disabled>
                Open
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No documents attached" message="Edit the expense to upload the receipt or invoice." />
      )}

    </Modal>
  );
}