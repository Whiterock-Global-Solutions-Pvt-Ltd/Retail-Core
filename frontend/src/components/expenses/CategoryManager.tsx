"use client";

import { useState, type FormEvent } from "react";
import { Plus, Power, Trash2 } from "lucide-react";
import {
  useApp,
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DataTable,
  IconButton,
  StatusBadge,
  TextField,
  type Column,
} from "@/components";
import { formatCurrency } from "@/lib/utils";
import type { ExpenseCategory } from "@/lib/expenses";

export interface CategoryUsage {
  count: number;
  total: number;
}

interface CategoryManagerProps {
  initialCategories: ExpenseCategory[];
  usage: Record<string, CategoryUsage>;
}

export function CategoryManager({ initialCategories, usage }: CategoryManagerProps) {
  const [categories, setCategories] = useState(initialCategories);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [toDelete, setToDelete] = useState<ExpenseCategory | null>(null);
  const allowed = useApp().access("expenses.categories");

  function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) return setError("Type a category name.");
    if (clean.length > 40) return setError("Keep the name under 40 characters.");
    if (categories.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      return setError(`“${clean}” already exists.`);
    }
    // TODO: POST /api/expense-categories/ { name: clean }
    setCategories((prev) => [...prev, { name: clean, isDefault: false, active: true }]);
    setName("");
    setError("");
    setFlash(`“${clean}” added. It's now available when adding an expense.`);
  }

  function toggle(c: ExpenseCategory) {
    // TODO: PATCH /api/expense-categories/{name}/ { active }
    setCategories((prev) => prev.map((x) => (x.name === c.name ? { ...x, active: !x.active } : x)));
    setFlash(c.active ? `“${c.name}” turned off. Old expenses keep it.` : `“${c.name}” turned on again.`);
  }

  function confirmDelete() {
    if (!toDelete) return;
    // TODO: DELETE /api/expense-categories/{name}/
    setCategories((prev) => prev.filter((x) => x.name !== toDelete.name));
    setFlash(`“${toDelete.name}” deleted.`);
  }

  const columns: Column<ExpenseCategory>[] = [
    { key: "name", header: "Category", className: "font-medium" },
    {
      key: "type",
      header: "Type",
      cell: (c) => <Badge tone={c.isDefault ? "info" : "neutral"}>{c.isDefault ? "Default" : "Custom"}</Badge>,
    },
    { key: "count", header: "Expenses", align: "right", cell: (c) => usage[c.name]?.count ?? 0 },
    { key: "total", header: "Total spent", align: "right", cell: (c) => formatCurrency(usage[c.name]?.total ?? 0) },
    { key: "active", header: "Status", cell: (c) => <StatusBadge status={c.active ? "Active" : "Inactive"} /> },
  ];

  return (
    <>
      {allowed.add && (
      <Card>
        <CardHeader title="Add a category" description="Custom categories appear in the category list on the Add expense form." />
        <form onSubmit={handleAdd} noValidate className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <TextField
              label="Category name"
              name="name"
              placeholder="e.g. Security, Cleaning, Advertising"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              error={error}
            />
          </div>
          <Button type="submit" icon={<Plus className="size-4" aria-hidden="true" />} className="mt-[26px]">
            Add category
          </Button>
        </form>
      </Card>
      )}

      {flash && <Alert tone="success">{flash}</Alert>}

      <DataTable
        columns={columns}
        rows={categories}
        getRowId={(c) => c.name}
        minWidth={700}
        actions={(c) => {
          const used = (usage[c.name]?.count ?? 0) > 0;
          const canDelete = !c.isDefault && !used;
          return (
            <div className="inline-flex gap-1.5">
              {allowed.edit && (
                <IconButton
                  label={c.active ? `Turn off ${c.name}` : `Turn on ${c.name}`}
                  icon={<Power className="size-4" />}
                  onClick={() => toggle(c)}
                />
              )}
              {allowed.delete && (
              <IconButton
                label={
                  c.isDefault
                    ? "Default categories can't be deleted. Turn it off instead."
                    : used
                      ? "Used by expenses. Turn it off instead."
                      : `Delete ${c.name}`
                }
                tone="danger"
                icon={<Trash2 className="size-4" />}
                disabled={!canDelete}
                className="disabled:cursor-not-allowed disabled:opacity-40"
                onClick={() => setToDelete(c)}
              />
              )}
            </div>
          );
        }}
        footer={
          <p className="border-t border-line px-4 py-3.5 text-[13px] text-muted">
            Turned-off categories are hidden from the Add expense form, but past expenses keep them. Default categories and
            categories already in use can only be turned off, not deleted.
          </p>
        }
      />

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete category?"
        message={`“${toDelete?.name ?? ""}” will be removed from the list.`}
        confirmLabel="Delete category"
        danger
      />
    </>
  );
}