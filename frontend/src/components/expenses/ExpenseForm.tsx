"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, X } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  FileUploadField,
  FormActions,
  FormSection,
  KeyValueList,
  SelectField,
  TextAreaField,
  TextField,
  TwoColumn,
  useApp,
} from "@/components";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  EXPENSE_PAYMENT_METHODS,
  todayLocal,
  type ExpenseCategory,
  type ExpenseRecord,
} from "@/lib/expenses";

const NEW_CATEGORY = "__new";

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type AttachmentKind = "Receipt" | "Document";
interface PickedFile {
  file: File;
  kind: AttachmentKind;
}

const fileKey = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;

/**
 * Add newly picked files to the list, skipping any already in it.
 * The first file is tagged "Receipt" when the expense has none yet; the rest "Document". The user can change each tag.
 */
function addFiles(prev: PickedFile[], picked: File[], hasReceipt: boolean): PickedFile[] {
  const have = new Set(prev.map((p) => fileKey(p.file)));
  let receiptTaken = hasReceipt || prev.some((p) => p.kind === "Receipt");
  const added = picked
    .filter((f) => !have.has(fileKey(f)))
    .map((file): PickedFile => {
      const kind: AttachmentKind = receiptTaken ? "Document" : "Receipt";
      receiptTaken = true;
      return { file, kind };
    });
  return [...prev, ...added];
}

type FieldErrors = Record<string, string>;

function withoutKey(errors: FieldErrors, key: string): FieldErrors {
  const copy = { ...errors };
  delete copy[key];
  return copy;
}

// "Today" is only known in the browser. On the server it is "" so the HTML matches.
const noSubscribe = () => () => {};
const serverToday = () => "";

interface ExpenseFormProps {
  /** Pass an expense to edit it. Leave it out to add a new one. */
  expense?: ExpenseRecord;
  categories: ExpenseCategory[];
}

/** One form for both "Add expense" and "Edit expense". */
export function ExpenseForm({ expense, categories }: ExpenseFormProps) {
  const isEdit = expense !== undefined;
  const router = useRouter();
  const { user, shops, shopId: topShop, access } = useApp();
  // Expenses › Receipts & documents (Users & Roles): see / upload / remove attachments
  const docs = access("expenses.documents");
  const today = useSyncExternalStore(noSubscribe, todayLocal, serverToday);

  // Start from the expense being edited, or from the shop picked in the top bar
  const [shopId, setShopId] = useState(expense?.shopId ?? (topShop !== "all" ? topShop : ""));
  const [categoryList, setCategoryList] = useState(() => {
    const active = categories.filter((c) => c.active).map((c) => c.name);
    // Keep an old expense's category in the list even if it was turned off later
    return expense && !active.includes(expense.category) ? [...active, expense.category] : active;
  });
  const [category, setCategory] = useState(expense?.category ?? "");
  const [newCategory, setNewCategory] = useState("");
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [files, setFiles] = useState<PickedFile[]>([]);
  // Names of already-saved attachments the user removed while editing
  const [removed, setRemoved] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // The business is not picked any more: it comes from the chosen shop.
  const businessId = shops.find((s) => s.id === shopId)?.businessId ?? expense?.businessId ?? "";
  const kept = expense?.attachments.filter((a) => !removed.includes(a.name)) ?? [];

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function clearError(name: string) {
    if (errors[name]) setErrors((prev) => withoutKey(prev, name));
  }

  function addCategory() {
    const name = newCategory.trim();
    if (!name) {
      setErrors((prev) => ({ ...prev, new_category: "Type a name for the new category." }));
      return;
    }
    const existing = categoryList.find((c) => c.toLowerCase() === name.toLowerCase());
    if (!existing) {
      // TODO: POST /api/expense-categories/ { name }
      setCategoryList((prev) => [...prev, name]);
    }
    setCategory(existing ?? name);
    setNewCategory("");
    setErrors((prev) => withoutKey(withoutKey(prev, "new_category"), "category"));
  }

  function validate(data: Record<string, string>): FieldErrors {
    const found: FieldErrors = {};
    const value = Number(amount);

    if (!shopId) found.shop = "Select the shop.";
    if (!data.date) found.date = "Enter the expense date.";
    else if (today && data.date > today) found.date = "The expense date can't be in the future.";
    if (!category || category === NEW_CATEGORY) found.category = "Select a category, or add a new one.";
    if (!data.description?.trim() || data.description.trim().length < 3) found.description = "Describe what this expense was for.";
    if (!amount || !(value > 0)) found.amount = "Enter an amount greater than 0.";
    else if (value > 100_000_000) found.amount = "That amount looks too large. Please check it.";
    if (!data.payment_method) found.payment_method = "Select how it was paid.";
    if (!data.paid_to?.trim()) found.paid_to = "Enter who was paid.";
    return found;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data: Record<string, string> = {};
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string") data[key] = value.trim();
    });

    const found = validate(data);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      const payload = {
        ...data,
        business: businessId,
        shop: shopId,
        category,
        amount: Number(amount),
        removed_attachments: removed,
      };
      // TODO: send as multipart/form-data with the files, e.g.
      // const body = new FormData();
      // Object.entries(payload).forEach(([k, v]) => body.append(k, String(v)));
      // files.forEach(({ file, kind }) => body.append(kind === "Receipt" ? "receipt" : "documents", file));
      // await fetch(`${API_URL}/expenses/${isEdit ? `${expense.id}/` : ""}`, { method: isEdit ? "PUT" : "POST", body });
      console.log(isEdit ? "Update expense" : "Create expense", payload, files.map(({ file, kind }) => `${kind}: ${file.name}`));

      setDirty(false);
      router.push("/expenses");
      router.refresh();
    } catch {
      setSaveError("The expense could not be saved. Check your connection and try again.");
      setSaving(false);
    }
  }

  const errorCount = Object.keys(errors).length;
  const amountValue = Number(amount);

  return (
    <TwoColumn
      main={
        <form
          noValidate
          onSubmit={handleSubmit}
          onChange={(e) => {
            setDirty(true);
            clearError((e.target as EventTarget & { name?: string }).name ?? "");
          }}
          className="flex flex-col gap-5"
        >
          {errorCount > 0 && (
            <Alert tone="danger">
              Please fix {errorCount === 1 ? "1 field" : `${errorCount} fields`} marked in red before saving.
            </Alert>
          )}
          {saveError && <Alert tone="danger">{saveError}</Alert>}

          <FormSection title="Where & when" columns={2}>
            <SelectField
              label="Shop"
              name="shop"
              required
              placeholder="Select shop"
              value={shopId}
              onChange={(e) => setShopId(e.target.value)}
              options={shops.map((s) => ({ value: s.id, label: s.name }))}
              error={errors.shop}
            />
            <TextField
              // Re-mounts once "today" is known in the browser, so the default date appears
              key={isEdit ? "date" : `date-${today}`}
              label="Expense date"
              name="date"
              type="date"
              required
              max={today || undefined}
              defaultValue={expense?.date ?? today}
              error={errors.date}
            />
          </FormSection>

          <FormSection title="Expense details" columns={2}>
            <SelectField
              label="Expense category"
              name="category"
              required
              placeholder="Select category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[...categoryList.map((c) => ({ value: c, label: c })), { value: NEW_CATEGORY, label: "+ Add new category…" }]}
              error={errors.category}
            />
            {category === NEW_CATEGORY && (
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <TextField
                    label="New category name"
                    name="new_category"
                    placeholder="e.g. Security"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCategory();
                      }
                    }}
                    error={errors.new_category}
                  />
                </div>
                <Button variant="secondary" onClick={addCategory} className={errors.new_category ? "mb-[22px]" : undefined}>
                  Add
                </Button>
              </div>
            )}
            <TextField
              label="Amount (LKR)"
              name="amount"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              hint={amountValue > 0 ? formatCurrency(amountValue) : undefined}
              error={errors.amount}
            />
            <TextField
              label="Expense description"
              name="description"
              required
              full
              placeholder="e.g. CEB bill – October usage"
              defaultValue={expense?.description}
              error={errors.description}
            />
          </FormSection>

          <FormSection title="Payment" columns={3}>
            <SelectField
              label="Payment method"
              name="payment_method"
              required
              placeholder="Select method"
              options={EXPENSE_PAYMENT_METHODS}
              defaultValue={expense?.paymentMethod ?? ""}
              error={errors.payment_method}
            />
            <TextField
              label="Paid to"
              name="paid_to"
              required
              placeholder="Person or company"
              defaultValue={expense?.paidTo}
              error={errors.paid_to}
            />
            <TextField
              label="Invoice number"
              name="invoice_number"
              placeholder="From the bill or invoice (optional)"
              defaultValue={expense?.invoiceNumber}
            />
          </FormSection>

          <FormSection title="Notes">
            <TextAreaField label="Notes" name="notes" placeholder="Anything else to know (optional)" defaultValue={expense?.notes} />
          </FormSection>
        </form>
      }
      aside={
        <>
          <KeyValueList
            title="Summary"
            items={[
              { label: "Amount", value: amountValue > 0 ? formatCurrency(amountValue) : "—" },
              { label: "Category", value: category && category !== NEW_CATEGORY ? category : "—" },
              {
                label: "Shop",
                value: shopId ? shops.find((s) => s.id === shopId)?.name : "—",
              },
            ]}
          />
          <KeyValueList
            title="Record info"
            items={[
              { label: "Expense ID", value: expense?.id ?? "Generated on save" },
              { label: "Submitted by", value: expense?.submittedBy ?? user.fullName },
              { label: "Submitted date", value: expense ? formatDate(expense.submittedAt.slice(0, 10)) : "On save" },
            ]}
          />


          {(docs.view || docs.add) && (
          <FormSection title="Receipt & documents" description="A photo of the receipt is enough. Attach it so the expense can be checked later.">
            {docs.view && kept.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-ink-2">Already attached</span>
                <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                  {kept.map((a) => (
                    <li key={a.name} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                      <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate font-medium">{a.name}</span>
                      <Badge tone={a.kind === "Receipt" ? "info" : "neutral"}>{a.kind}</Badge>
                      {docs.delete && (
                        <RemoveButton
                          name={a.name}
                          onClick={() => {
                            setRemoved((prev) => [...prev, a.name]);
                            setDirty(true);
                          }}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {docs.add && (
            <>
            <FileUploadField
              label={kept.length > 0 ? "Add more files" : "Receipt & other documents"}
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
              hint="Photos, PDF, Word or Excel · up to 10 MB each · pick one or more"
              multiple
              showNames={false}
              onFiles={(picked) => {
                setFiles((prev) => addFiles(prev, picked, kept.some((a) => a.kind === "Receipt")));
                setDirty(true);
              }}
            />
            <PickedFiles
              files={files}
              onKindChange={(i, kind) => {
                setFiles((prev) => prev.map((p, j) => (j === i ? { ...p, kind } : p)));
                setDirty(true);
              }}
              onRemove={(i) => {
                setFiles((prev) => prev.filter((_, j) => j !== i));
                setDirty(true);
              }}
            />
            </>
            )}
          </FormSection>
          )}

          <FormActions cancelHref="/expenses" submitLabel={isEdit ? "Save changes" : "Submit expense"} submitting={saving} />
        </>

        
      }
    />
  );
}

function RemoveButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md p-1 text-muted hover:bg-red-50 hover:text-red-700"
      aria-label={`Remove ${name}`}
      title="Remove"
    >
      <X className="size-4" aria-hidden="true" />
    </button>
  );
}

/** Files picked in this visit (not uploaded yet): a Receipt / Document choice and a remove button for each. */
function PickedFiles({
  files,
  onKindChange,
  onRemove,
}: {
  files: PickedFile[];
  onKindChange: (index: number, kind: AttachmentKind) => void;
  onRemove: (index: number) => void;
}) {
  if (files.length === 0) return null;
  return (
    <ul className="-mt-2 flex flex-col divide-y divide-line rounded-lg border border-line">
      {files.map(({ file, kind }, i) => (
        <li key={fileKey(file)} className="flex items-center gap-2.5 px-3 py-2 text-sm">
          <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium" title={file.name}>
              {file.name}
            </span>
            <span className="text-xs text-muted">{formatSize(file.size)}</span>
          </span>
          <select
            aria-label={`Type of ${file.name}`}
            value={kind}
            onChange={(e) => onKindChange(i, e.target.value as AttachmentKind)}
            className="h-8 rounded-md border border-line-strong bg-surface px-1.5 text-xs font-medium text-ink"
          >
            <option value="Receipt">Receipt</option>
            <option value="Document">Document</option>
          </select>
          <RemoveButton name={file.name} onClick={() => onRemove(i)} />
        </li>
      ))}
    </ul>
  );
}
