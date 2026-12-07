"use client";

import { Button, KeyValueList, Modal } from "@/components";
import { DocumentPanel } from "@/components/documents/DocumentPanel";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ExpenseRow } from "@/lib/expenses";

import { Can } from "@/components/providers/AppProvider";
/** "Doc view": the expense's receipt and documents, plus the manager's comment. */
export function ExpenseDocsModal({
  expense,
  onClose,
  onChange,
}: {
  expense: ExpenseRow;
  onClose: () => void;
  /** After an upload or delete, so the list's paperclip count stays right */
  onChange?: (attachments: ExpenseRow["attachments"]) => void;
}) {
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

      <DocumentPanel
        owner="expense"
        ownerId={expense.id}
        documents={expense.attachments.map((a) => ({ name: a.name, sizeKb: a.sizeKb, type: a.kind }))}
        emptyHint="Upload the receipt or invoice."
        uploadType={expense.attachments.some((a) => a.kind === "Receipt") ? "Document" : "Receipt"}
        onChange={(docs) =>
          onChange?.(
            docs.map((d) => ({ name: d.name, sizeKb: d.sizeKb ?? 1, kind: d.type === "Receipt" ? "Receipt" : "Document" })),
          )
        }
      />

    </Modal>
  );
}