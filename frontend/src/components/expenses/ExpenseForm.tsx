"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  FileUploadField,
  FormActions,
  FormSection,
  KeyValueList,
  SelectField,
  StatusBadge,
  TextAreaField,
  TextField,
  TwoColumn,
  useApp,
} from "@/components";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  EXPENSE_PAYMENT_METHODS,
  EXPENSE_STATUSES,
  todayLocal,
  type ExpenseCategory,
  type ExpenseRecord,
} from "@/lib/expenses";

const NEW_CATEGORY = "__new";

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
  const { user, businesses, shops, businessId: topBusiness, shopId: topShop, can } = useApp();
  const today = useSyncExternalStore(noSubscribe, todayLocal, serverToday);
  const isManager = can("approve_expenses");

  // Start from the expense being edited, or from the business/shop picked in the top bar
  const [businessId, setBusinessId] = useState(expense?.businessId ?? (topBusiness !== "all" ? topBusiness : ""));
  const [shopId, setShopId] = useState(expense?.shopId ?? (topShop !== "all" ? topShop : ""));
  const [categoryList, setCategoryList] = useState(() => {
    const active = categories.filter((c) => c.active).map((c) => c.name);
    // Keep an old expense's category in the list even if it was turned off later
    return expense && !active.includes(expense.category) ? [...active, expense.category] : active;
  });
  const [category, setCategory] = useState(expense?.category ?? "");
  const [newCategory, setNewCategory] = useState("");
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [status, setStatus] = useState(expense?.status ?? "Pending");
  const [receipt, setReceipt] = useState<File[]>([]);
  const [documents, setDocuments] = useState<File[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const shopOptions = shops.filter((s) => s.businessId === businessId);
  const existingReceipts = expense?.attachments.filter((a) => a.kind === "Receipt") ?? [];
  const existingDocs = expense?.attachments.filter((a) => a.kind === "Document") ?? [];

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

    if (!businessId) found.business = "Select the business.";
    if (!shopId) found.shop = "Select the shop.";
    if (!data.date) found.date = "Enter the expense date.";
    else if (today && data.date > today) found.date = "The expense date can't be in the future.";
    if (!category || category === NEW_CATEGORY) found.category = "Select a category, or add a new one.";
    if (!data.description?.trim() || data.description.trim().length < 3) found.description = "Describe what this expense was for.";
    if (!amount || !(value > 0)) found.amount = "Enter an amount greater than 0.";
    else if (value > 100_000_000) found.amount = "That amount looks too large. Please check it.";
    if (!data.payment_method) found.payment_method = "Select how it was paid.";
    if (!data.paid_to?.trim()) found.paid_to = "Enter who was paid.";
    if (isEdit && isManager && status === "Rejected" && !data.manager_comments?.trim()) {
      found.manager_comments = "Explain why the expense is rejected so the staff member can fix it.";
    }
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
        status: isEdit ? status : "Pending",
      };
      // TODO: send as multipart/form-data with the files, e.g.
      // const body = new FormData();
      // Object.entries(payload).forEach(([k, v]) => body.append(k, String(v)));
      // receipt.forEach((f) => body.append("receipt", f));
      // documents.forEach((f) => body.append("documents", f));
      // await fetch(`${API_URL}/expenses/${isEdit ? `${expense.id}/` : ""}`, { method: isEdit ? "PUT" : "POST", body });
      console.log(isEdit ? "Update expense" : "Create expense", payload, [...receipt, ...documents].map((f) => f.name));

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
          {isEdit && expense.status === "Rejected" && expense.managerComments && (
            <Alert tone="danger">
              <span className="font-semibold">Rejected:</span> {expense.managerComments}
            </Alert>
          )}

          <FormSection title="Where & when" columns={2}>
            <SelectField
              label="Business"
              name="business"
              required
              placeholder="Select business"
              value={businessId}
              onChange={(e) => {
                setBusinessId(e.target.value);
                // Clear the shop if it belongs to another business
                if (!shops.some((s) => s.id === shopId && s.businessId === e.target.value)) setShopId("");
              }}
              options={businesses.map((b) => ({ value: b.id, label: b.name }))}
              error={errors.business}
            />
            <SelectField
              label="Shop"
              name="shop"
              required
              placeholder={businessId ? "Select shop" : "Select a business first"}
              disabled={!businessId}
              value={shopId}
              onChange={(e) => setShopId(e.target.value)}
              options={shopOptions.map((s) => ({ value: s.id, label: s.name }))}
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

          <FormSection title="Payment" columns={2}>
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

          <FormSection title="Receipt & documents" description="A photo of the receipt is enough. Expenses without a receipt are often rejected.">
            {(existingReceipts.length > 0 || existingDocs.length > 0) && (
              <ul className="col-span-full flex flex-col divide-y divide-line rounded-lg border border-line">
                {[...existingReceipts, ...existingDocs].map((a) => (
                  <li key={a.name} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                    <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-medium">{a.name}</span>
                    <Badge tone={a.kind === "Receipt" ? "info" : "neutral"}>{a.kind}</Badge>
                  </li>
                ))}
              </ul>
            )}
            <FileUploadField
              label={existingReceipts.length > 0 ? "Replace receipt / invoice" : "Receipt / invoice"}
              accept=".pdf,.jpg,.jpeg,.png"
              hint="Photo or PDF · up to 10 MB"
              full={false}
              onFiles={(f) => {
                setReceipt(f);
                setDirty(true);
              }}
            />
            <FileUploadField
              label="Other documents"
              accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx"
              multiple
              full={false}
              onFiles={(f) => {
                setDocuments(f);
                setDirty(true);
              }}
            />
          </FormSection>

          {isEdit && isManager && (
            <FormSection title="Manager review" description="Only managers with approval rights see this section." columns={2}>
              <SelectField
                label="Status"
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
                options={EXPENSE_STATUSES}
              />
              <TextAreaField
                label="Manager comments"
                name="manager_comments"
                placeholder={status === "Rejected" ? "Why is it rejected? What should be fixed?" : "Optional"}
                required={status === "Rejected"}
                defaultValue={expense.managerComments}
                error={errors.manager_comments}
              />
            </FormSection>
          )}

          <FormSection title="Notes">
            <TextAreaField label="Notes" name="notes" placeholder="Anything else to know (optional)" defaultValue={expense?.notes} />
          </FormSection>

          <FormActions cancelHref="/expenses" submitLabel={isEdit ? "Save changes" : "Submit expense"} submitting={saving} />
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
              { label: "Status", value: <StatusBadge status={isEdit ? status : "Pending"} /> },
            ]}
          />
          {!isEdit && <Alert>New expenses go to a manager for approval. You&apos;ll see the result in the expense list.</Alert>}
        </>
      }
    />
  );
}