"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createRole } from "@/lib/users/actions";
import { checkRole, rolePermissions } from "@/lib/users";
import { ALL_PERMISSIONS } from "@/lib/access";
import { AccessTable } from "./AccessTable";
import type { PermissionKey, Role } from "@/types/users";

const inputCls =
  "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-4">
        <h2 className="m-0 text-base font-semibold text-gray-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function FormActions({
  cancelHref,
  submitLabel,
  submitting,
}: {
  cancelHref: string;
  submitLabel: string;
  submitting: boolean;
}) {
  return (
    <div className="flex justify-end gap-3">
      <Link
        href={cancelHref}
        className="inline-flex h-10 items-center rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700"
      >
        Cancel
      </Link>
      <button
        type="submit"
        disabled={submitting}
        className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white disabled:opacity-60"
      >
        {submitting ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}

/** New custom role: a name, a short description and its permissions (optionally copied from another role). */
export function RoleForm({ roles }: { roles: Role[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [permissions, setPermissions] = useState<PermissionKey[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const copy = (roleId: string) => {
    setCopyFrom(roleId);
    setPermissions(rolePermissions(roles.find((r) => r.id === roleId)));
  };
  const submit = async () => {
    const problem = checkRole({ name }, roles);
    if (problem) return setError(problem);
    setSaving(true);
    try {
      const result = await createRole({ name, description, permissions });
      if (!result.ok) {
        setSaving(false);
        return setError(result.error);
      }
      router.push("/users/roles");
      router.refresh();
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error ? err.message : "Couldn't save the role. Try again.");
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex max-w-5xl flex-col gap-5"
    >
      <FormSection title="Role details">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
          Role name
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="e.g. Cashier"
            className={inputCls}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
          Start from
          <select value={copyFrom} onChange={(e) => copy(e.target.value)} className={inputCls}>
            <option value="">No permissions</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                Copy {r.name}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-full flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
          Description
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What this role is for"
            className={inputCls}
          />
        </label>
      </FormSection>

      <section className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 p-5">
          <h2 className="m-0 text-base font-semibold text-gray-900">Permissions</h2>
          <p className="mt-1 text-sm text-muted">
            {permissions.length} of {ALL_PERMISSIONS.length} ticked. Add, Edit, Delete and Approve also turn View on.
          </p>
        </div>
        <AccessTable value={permissions} onChange={setPermissions} />
      </section>

      {error && (
        <p role="alert" className="m-0 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}
      <FormActions cancelHref="/users/roles" submitLabel="Create role" submitting={saving} />
    </form>
  );
}