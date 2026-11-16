"use client";

import { useState } from "react";
import { Download, FileText, Wallet } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  DataTable,
  EmptyState,
  FileUploadField,
  KeyValueList,
  StatCard,
  StatGrid,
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
  statusAfterPayment,
  type SupplierDocument,
  type SupplierPayment,
  type SupplierProduct,
  type SupplierProfileData,
  type SupplierPurchase,
} from "@/lib/suppliers";
import { RecordPaymentModal, type NewPayment } from "./RecordPaymentModal";

type TabId = "overview" | "products" | "purchases" | "payments" | "documents";

const purchaseColumns: Column<SupplierPurchase>[] = [
  { key: "id", header: "PO number", className: "font-semibold whitespace-nowrap" },
  { key: "date", header: "Date", cell: (p) => formatDate(p.date) },
  { key: "shop", header: "Shop" },
  { key: "items", header: "Items", align: "right" },
  { key: "total", header: "Total", align: "right", cell: (p) => formatCurrency(p.total) },
  { key: "paid", header: "Paid", align: "right", cell: (p) => formatCurrency(p.paid) },
  {
    key: "balance",
    header: "Balance",
    align: "right",
    cell: (p) => <span className={cn(balanceOf(p) > 0 && "font-semibold")}>{formatCurrency(balanceOf(p))}</span>,
  },
  { key: "dueDate", header: "Due date", cell: (p) => formatDate(p.dueDate) },
  { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
];

const paymentColumns: Column<SupplierPayment>[] = [
  { key: "id", header: "Payment ID", className: "font-semibold whitespace-nowrap" },
  { key: "date", header: "Date", cell: (p) => formatDate(p.date) },
  { key: "purchaseId", header: "Purchase order" },
  { key: "method", header: "Method" },
  { key: "reference", header: "Reference", cell: (p) => p.reference ?? <span className="text-muted">—</span> },
  { key: "recordedBy", header: "Recorded by" },
  { key: "amount", header: "Amount", align: "right", cell: (p) => <span className="font-semibold">{formatCurrency(p.amount)}</span> },
];

const productColumns: Column<SupplierProduct>[] = [
  { key: "sku", header: "SKU", className: "font-semibold" },
  { key: "name", header: "Product" },
  { key: "unit", header: "Unit" },
  { key: "lastCost", header: "Last cost", align: "right", cell: (p) => formatCurrency(p.lastCost) },
  { key: "lastSupplied", header: "Last supplied", cell: (p) => formatDate(p.lastSupplied) },
];

export function SupplierProfile({ data }: { data: SupplierProfileData }) {
  const { supplier, products } = data;
  const { user } = useApp();

  const [tab, setTab] = useState<TabId>("overview");
  const [purchases, setPurchases] = useState(data.purchases);
  const [payments, setPayments] = useState(data.payments);
  const [documents, setDocuments] = useState(data.documents);
  const [paying, setPaying] = useState(false);
  const [flash, setFlash] = useState("");

  const unpaid = purchases.filter((p) => balanceOf(p) > 0);
  const totalPurchased = purchases.reduce((s, p) => s + p.total, 0);
  const totalPaid = purchases.reduce((s, p) => s + p.paid, 0);
  const outstanding = outstandingOf(purchases);
  const lastPurchase = purchases[0]?.date;

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "overview", label: "Supplier information" },
    { id: "products", label: "Supplied products", count: products.length },
    { id: "purchases", label: "Purchase history", count: purchases.length },
    { id: "payments", label: "Payment history", count: payments.length },
    { id: "documents", label: "Documents", count: documents.length },
  ];

  function savePayment(p: NewPayment) {
    // TODO: POST /api/suppliers/{id}/payments/ then router.refresh()
    const payment: SupplierPayment = {
      id: `PAY-${String(Date.now()).slice(-5)}`,
      supplierId: supplier.id,
      recordedBy: user.fullName,
      ...p,
    };
    setPayments((prev) => [payment, ...prev]);
    setPurchases((prev) =>
      prev.map((po) => {
        if (po.id !== p.purchaseId) return po;
        const paid = po.paid + p.amount;
        return { ...po, paid, status: statusAfterPayment(po, paid) };
      }),
    );
    setPaying(false);
    setTab("payments");
    setFlash(`Payment of ${formatCurrency(p.amount)} recorded for ${p.purchaseId}.`);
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
      size="sm"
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
      <p className="-mt-3 text-sm text-muted">
        {supplier.company} · {supplier.id} · <StatusBadge status={supplier.status} />
      </p>

      <StatGrid>
        <StatCard label="Total purchased" value={formatCurrency(totalPurchased)} hint={`${purchases.length} purchase orders`} />
        <StatCard label="Total paid" value={formatCurrency(totalPaid)} tone="success" />
        <StatCard
          label="Outstanding balance"
          value={formatCurrency(outstanding)}
          tone={outstanding > 0 ? "danger" : "success"}
          hint={outstanding > 0 ? `${unpaid.length} unpaid purchase order${unpaid.length > 1 ? "s" : ""}` : "Fully paid"}
        />
        <StatCard label="Last purchase" value={lastPurchase ? formatDate(lastPurchase) : "—"} />
      </StatGrid>

      {flash && <Alert tone="success">{flash}</Alert>}

      {/* Tabs (switch in the page, no reload) */}
      <div role="tablist" aria-label="Supplier profile" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line">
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
                  <p className={cn("text-2xl font-bold tabular-nums", outstanding > 0 ? "text-red-700" : "text-green-700")}>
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
                  {recordPaymentButton}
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
          <DataTable
            columns={purchaseColumns}
            rows={purchases}
            getRowId={(p) => p.id}
            minWidth={1000}
            emptyMessage="No purchases from this supplier yet."
            footer={
              <p className="flex flex-wrap justify-end gap-x-6 gap-y-1 border-t border-line px-4 py-3.5 text-[13px] text-muted">
                <span>
                  Total purchased <strong className="text-ink">{formatCurrency(totalPurchased)}</strong>
                </span>
                <span>
                  Outstanding <strong className={outstanding > 0 ? "text-red-700" : "text-ink"}>{formatCurrency(outstanding)}</strong>
                </span>
              </p>
            }
          />
        )}

        {tab === "payments" && (
          <DataTable
            columns={paymentColumns}
            rows={payments}
            getRowId={(p) => p.id}
            minWidth={900}
            toolbar={
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
                <p className="text-[13px] text-muted">
                  Total paid <strong className="text-ink">{formatCurrency(totalPaid)}</strong>
                </p>
                {recordPaymentButton}
              </div>
            }
            emptyMessage="No payments recorded for this supplier yet."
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
                    <Button variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden="true" />} disabled>
                      Download
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No documents yet" message="Upload the business registration or a price list below." />
            )}
            <FileUploadField label="Upload more documents" accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx" multiple onFiles={addDocuments} />
          </Card>
        )}
      </div>

      {paying && <RecordPaymentModal unpaid={unpaid} onClose={() => setPaying(false)} onSave={savePayment} />}
    </>
  );
}