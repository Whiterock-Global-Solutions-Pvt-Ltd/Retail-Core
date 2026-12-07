"use client";

import { useState } from "react";
import { Pencil, Truck } from "lucide-react";
import { Button, Card, CardHeader, PageHeader, StatusBadge, useApp } from "@/components";
import { DocumentPanel } from "@/components/documents/DocumentPanel";
import { formatDate } from "@/lib/utils";
import type { ShopRecord } from "@/lib/shops";
import type { SupplierRecord } from "@/types/suppliers";
import { ShopForm } from "./ShopForm";

export type ShopSupplierSummary = Pick<
  SupplierRecord,
  "name" | "category" | "contactPerson" | "phone" | "paymentTerms" | "status"
>;

interface ShopDetailsFormProps {
  shop: ShopRecord;
  /** Supplier ID → the details shown on the Suppliers card */
  suppliers: Record<string, ShopSupplierSummary>;
  /** Open straight in edit mode (?edit=1, e.g. from the pencil in the shops list). */
  startEditing?: boolean;
}

/**
 * Shop details page: the same layout as the Add shop form, with every field locked.
 * "Edit shop" unlocks the fields right here; Save or Cancel locks them again.
 */
export function ShopDetailsForm({ shop, suppliers, startEditing = false }: ShopDetailsFormProps) {
  const allowed = useApp().access("shops");
  const [editing, setEditing] = useState(startEditing && allowed.edit);
  // Bumped on Cancel so the form throws away unsaved changes
  const [formKey, setFormKey] = useState(0);

  return (
    <>
      <PageHeader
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
        footer={
          // Saved suppliers and documents (managed from their own pages, so they aren't part of the
          // saved form data). Shown before Cancel / Save so the buttons stay at the bottom of the page.
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title="Suppliers" />
              {shop.supplierIds?.length ? (
                <ul className="m-0 grid list-none gap-2 p-0">
                  {shop.supplierIds.map((id) => {
                    const s = suppliers[id];
                    return (
                      <li key={id}>
                        <a
                          href={`/suppliers/${id}`}
                          className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 hover:border-brand"
                        >
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                            <Truck className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold text-ink">{s?.name ?? id}</span>
                            {s && (
                              <span className="block truncate text-xs text-muted">
                                {s.category} · {s.contactPerson} · {s.phone}
                              </span>
                            )}
                          </span>
                          {s && (
                            <span className="hidden shrink-0 text-right text-xs text-muted sm:block">
                              {s.paymentTerms}
                              {s.status === "Inactive" && <span className="block font-semibold text-red-700">Inactive</span>}
                            </span>
                          )}
                        </a>
                      </li>
                    );
                  })}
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
        }
      />
    </>
  );
}
