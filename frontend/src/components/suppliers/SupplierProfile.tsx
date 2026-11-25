"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, FileText, Plus, Wallet } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  DataTable,
  EmptyState,
  FileUploadField,
  KeyValueList,
  StatusBadge,
  TwoColumn,
  useApp,
  type Column,
} from "@/components";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  balanceOf,
  formatFileSize,
  maskAccount,
  outstandingOf,
  type SupplierDocument,
  type SupplierProduct,
  type SupplierProfileData,
  type SupplierRecord,
} from "@/lib/suppliers";
import type { Product } from "@/types/index";
import { PaymentDrawer } from "@/components/suppliers/PaymentDrawer";
import { PaymentsView } from "@/components/suppliers/PaymentsView";
import { PurchaseDrawer } from "@/components/suppliers/PurchaseDrawer";
import { PurchasesView } from "@/components/suppliers/PurchasesView";

type TabId = "overview" | "products" | "purchases" | "payments" | "documents";

const productColumns: Column<SupplierProduct>[] = [
  { key: "sku", header: "SKU", className: "font-semibold" },
  { key: "name", header: "Product" },
  { key: "unit", header: "Unit" },
  { key: "lastCost", header: "Last cost", align: "right", cell: (p) => formatCurrency(p.lastCost) },
  { key: "lastSupplied", header: "Last supplied", cell: (p) => formatDate(p.lastSupplied) },
];

interface SupplierProfileProps {
  data: SupplierProfileData;
  /** All suppliers (for names in the payment drawer) */
  suppliers: SupplierRecord[];
  /** Stock products, for new purchase orders */
  stockProducts: Product[];
}

export function SupplierProfile({ data, suppliers, stockProducts }: SupplierProfileProps) {
  const { supplier, products, purchases, payments } = data;
  const { user, access } = useApp();
  const canOrder = access("suppliers.purchases").add;
  const canPay = access("suppliers.payments").add;
  const router = useRouter();

  const [tab, setTab] = useState<TabId>("overview");
  const [documents, setDocuments] = useState(data.documents);
  const [paying, setPaying] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [flash, setFlash] = useState("");

  const unpaid = purchases.filter((p) => balanceOf(p) > 0);
  const totalPurchased = purchases.reduce((s, p) => s + p.total, 0);
  const totalPaid = purchases.reduce((s, p) => s + p.paid, 0);
  const outstanding = outstandingOf(purchases);
  const overdue = unpaid.filter((p) => p.status === "Overdue");

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "overview", label: "Supplier information" },
    { id: "products", label: "Supplied products", count: products.length },
    { id: "purchases", label: "Purchase orders", count: purchases.length },
    { id: "payments", label: "Payment history", count: payments.length },
    { id: "documents", label: "Documents", count: documents.length },
  ];

  // After a purchase or payment is saved: show the message and reload the figures from the server
  function saved(message: string, goTo: TabId) {
    setOrdering(false);
    setPaying(false);
    setTab(goTo);
    setFlash(message);
    router.refresh();
  }

  function addDocuments(files: File[]) {
    // TODO: upload with POST /api/suppliers/{id}/documents/ (multipart/form-data)
    const added: SupplierDocument[] = files.map((f, i) => ({
      id: `NEW-${Date.now()}-${i}`,
      supplierId: supplier.id,
      name: f.name,
      sizeKb: Math.max(1, Math.round(f.size / 1024)),
      uploadedAt: new Date().toISOString(),
      uploadedBy: user.fullName,
    }));
    setDocuments((prev) => [...added, ...prev]);
    if (added.length > 0) setFlash(`${added.length} document${added.length > 1 ? "s" : ""} added.`);
  }

  const recordPaymentButton = (
    <Button
      variant="secondary"
      icon={<Wallet className="size-4" aria-hidden="true" />}
      onClick={() => {
        setFlash("");
        setPaying(true);
      }}
      disabled={unpaid.length === 0}
    >
      Record payment
    </Button>
  );

  return (
    <>
      {/* Summary and the two main actions */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in px-5 py-4">
        <div>
          <p className="m-0 text-sm text-muted">
            {supplier.company} · {supplier.id} · {supplier.paymentTerms}
          </p>
          <p className="m-0 mt-1">
            <StatusBadge status={supplier.status} />
          </p>
        </div>
        {[
          ["Purchased", formatCurrency(totalPurchased), `${purchases.length} orders`],
          ["Paid", formatCurrency(totalPaid), `${payments.length} payments`],
        ].map(([label, value, hint]) => (
          <div key={label}>
            <p className="m-0 text-xs text-muted">{label}</p>
            <p className="m-0 font-semibold tabular-nums">{value}</p>
            <p className="m-0 text-xs text-muted">{hint}</p>
          </div>
        ))}
        <div>
          <p className="m-0 text-xs text-muted">Outstanding</p>
          <p className={cn("m-0 text-lg font-bold tabular-nums", outstanding > 0 ? "text-red-700" : "text-green-700")}>
            {formatCurrency(outstanding)}
          </p>
          <p className={cn("m-0 text-xs", overdue.length ? "font-medium text-red-700" : "text-muted")}>
            {overdue.length ? `${overdue.length} overdue` : outstanding > 0 ? `${unpaid.length} unpaid` : "Fully paid"}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2.5">
          {canPay && recordPaymentButton}
          {canOrder && (
          <Button
            icon={<Plus className="size-4" aria-hidden="true" />}
            disabled={supplier.status !== "Active"}
            title={supplier.status !== "Active" ? "Inactive suppliers can't get new orders" : undefined}
            onClick={() => {
              setFlash("");
              setOrdering(true);
            }}
          >
            New purchase
          </Button>
          )}
        </div>
      </div>

      {flash && <Alert tone="success">{flash}</Alert>}

      {/* Tabs (switch in the page, no reload) */}
      <div
        role="tablist"
        aria-label="Supplier profile"
        className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3.5 text-sm",
              tab === t.id ? "border-brand font-semibold text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-ink-2">{t.count}</span>
            )}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="flex flex-col gap-5">
        {tab === "overview" && (
          <TwoColumn
            main={
              <>
                <KeyValueList
                  title="Supplier information"
                  items={[
                    { label: "Supplier ID", value: supplier.id },
                    { label: "Supplier name", value: supplier.name },
                    { label: "Company name", value: supplier.company },
                    { label: "Supplier category", value: supplier.category },
                    { label: "Status", value: <StatusBadge status={supplier.status} /> },
                    { label: "Contact person", value: supplier.contactPerson },
                    {
                      label: "Phone number",
                      value: (
                        <a href={`tel:${supplier.phone.replace(/\s/g, "")}`} className="text-brand hover:underline">
                          {supplier.phone}
                        </a>
                      ),
                    },
                    {
                      label: "Email address",
                      value: supplier.email ? (
                        <a href={`mailto:${supplier.email}`} className="text-brand hover:underline">
                          {supplier.email}
                        </a>
                      ) : (
                        "—"
                      ),
                    },
                    { label: "Business address", value: [supplier.address, supplier.city].filter(Boolean).join(", ") },
                    { label: "Tax / registration no.", value: supplier.taxNumber ?? "—" },
                  ]}
                />
                <KeyValueList
                  title="Payment & bank details"
                  items={[
                    { label: "Payment terms", value: supplier.paymentTerms },
                    { label: "Bank name", value: supplier.bankName ?? "—" },
                    { label: "Account name", value: supplier.bankAccountName ?? "—" },
                    {
                      label: "Account number",
                      value: supplier.bankAccountNumber ? maskAccount(supplier.bankAccountNumber) : "—",
                    },
                  ]}
                />
                {supplier.notes && (
                  <Card>
                    <CardHeader title="Notes" />
                    <p className="whitespace-pre-line text-sm">{supplier.notes}</p>
                  </Card>
                )}
              </>
            }
            aside={
              <>
                <Card>
                  <CardHeader title="Outstanding balance" />
                  <p
                    className={cn(
                      "text-2xl font-bold tabular-nums",
                      outstanding > 0 ? "text-red-700" : "text-green-700",
                    )}
                  >
                    {formatCurrency(outstanding)}
                  </p>
                  {unpaid.length > 0 ? (
                    <ul className="flex flex-col divide-y divide-line text-[13px]">
                      {unpaid.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div>
                            <p className="font-semibold">{p.id}</p>
                            <p className="text-xs text-muted">Due {formatDate(p.dueDate)}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-semibold tabular-nums">{formatCurrency(balanceOf(p))}</span>
                            <StatusBadge status={p.status} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted">Nothing owed to this supplier.</p>
                  )}
                </Card>
                <KeyValueList
                  title="Record info"
                  items={[
                    { label: "Created date", value: formatDate(supplier.createdAt) },
                    { label: "Created by", value: supplier.createdBy },
                  ]}
                />
              </>
            }
          />
        )}

        {tab === "products" && (
          <DataTable
            columns={productColumns}
            rows={products}
            getRowId={(p) => p.sku}
            minWidth={640}
            emptyMessage="No products from this supplier yet. They appear here after the first purchase."
          />
        )}

        {tab === "purchases" && (
          <PurchasesView
            purchases={purchases}
            suppliers={suppliers}
            products={stockProducts}
            supplierId={supplier.id}
            showNewButton={false}
          />
        )}

        {tab === "payments" && (
          <PaymentsView
            payments={payments}
            purchases={purchases}
            suppliers={suppliers}
            supplierId={supplier.id}
            showRecordButton={false}
          />
        )}

        {tab === "documents" && (
          <Card>
            <CardHeader title="Uploaded documents" description="Registration certificates, price lists, agreements." />
            {documents.length > 0 ? (
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                {documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 px-3.5 py-3 text-sm">
                    <FileText className="size-5 shrink-0 text-muted" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{d.name}</p>
                      <p className="text-xs text-muted">
                        {formatFileSize(d.sizeKb)} · uploaded {formatDate(d.uploadedAt)} by {d.uploadedBy}
                      </p>
                    </div>
                    {/* TODO: link to the file URL from the API */}
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Download className="size-4" aria-hidden="true" />}
                      disabled
                    >
                      Download
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No documents yet" message="Upload the business registration or a price list below." />
            )}
            <FileUploadField
              label="Upload more documents"
              accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx"
              multiple
              onFiles={addDocuments}
            />
          </Card>
        )}
      </div>

      {paying && (
        <PaymentDrawer
          suppliers={suppliers}
          unpaid={unpaid}
          supplierId={supplier.id}
          onClose={() => setPaying(false)}
          onSaved={(m) => saved(m, "payments")}
        />
      )}
      {ordering && (
        <PurchaseDrawer
          suppliers={suppliers.filter((s) => s.status === "Active")}
          products={stockProducts}
          supplierId={supplier.id}
          onClose={() => setOrdering(false)}
          onSaved={(m) => saved(m, "purchases")}
        />
      )}
    </>
  );
}