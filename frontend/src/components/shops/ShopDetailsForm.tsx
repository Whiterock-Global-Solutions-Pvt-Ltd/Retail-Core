"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button, Card, CardHeader, PageHeader, StatusBadge, useApp } from "@/components";
import { DocumentPanel } from "@/components/documents/DocumentPanel";
import { formatDate } from "@/lib/utils";
import type { ShopRecord } from "@/lib/shops";
import { ShopForm } from "./ShopForm";

interface ShopDetailsFormProps {
  shop: ShopRecord;
  /** Supplier ID → name */
  supplierNames: Record<string, string>;
  /** Open straight in edit mode (?edit=1, e.g. from the pencil in the shops list). */
  startEditing?: boolean;
}

/**
 * Shop details page: the same layout as the Add shop form, with every field locked.
 * "Edit shop" unlocks the fields right here; Save or Cancel locks them again.
 */
export function ShopDetailsForm({ shop, supplierNames, startEditing = false }: ShopDetailsFormProps) {
  const allowed = useApp().access("shops");
  const [editing, setEditing] = useState(startEditing && allowed.edit);
  // Bumped on Cancel so the form throws away unsaved changes
  const [formKey, setFormKey] = useState(0);

  return (
    <>
      <PageHeader
        back={{ href: "/shops", label: "Back to shops" }}
        title={editing ? `Edit ${shop.name}` : shop.name}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status={shop.status} />
            <span className="text-sm text-muted">
              {shop.id} · Created {formatDate(shop.createdAt)} by {shop.createdBy}
            </span>
            {allowed.edit && !editing && (
              <Button onClick={() => setEditing(true)} icon={<Pencil className="size-4" aria-hidden="true" />}>
                Edit shop
              </Button>
            )}
          </div>
        }
      />

      <ShopForm
        key={formKey}
        shop={shop}
        readOnly={!editing}
        onSaved={() => setEditing(false)}
        onCancel={() => {
          setEditing(false);
          setFormKey((k) => k + 1);
        }}
      />

      {/* Saved suppliers and documents (managed from their own pages, so they stay outside the form) */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Suppliers" />
          {shop.supplierIds?.length ? (
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {shop.supplierIds.map((id) => (
                <li key={id}>
                  <a
                    href={`/suppliers/${id}`}
                    className="inline-block rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand hover:underline"
                  >
                    {supplierNames[id] ?? id}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-sm text-muted">No suppliers linked to this shop yet.</p>
          )}
        </Card>

        <Card>
          <CardHeader title="Documents" />
          <DocumentPanel
            owner="shop"
            ownerId={shop.id}
            documents={(shop.documents ?? []).map((d) => ({ name: d.name, type: d.type }))}
            emptyHint="Registration, lease, licences and similar files."
            uploadType="Other"
          />
        </Card>
      </div>
    </>
  );
}
