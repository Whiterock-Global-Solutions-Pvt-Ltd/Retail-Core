"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Alert, Button, SelectField, TextAreaField, TextField, useApp } from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { formatCurrency, formatDate } from "@/lib/utils";
import { todayLocal } from "@/lib/utils/dates";
import { createPurchase } from "@/lib/suppliers/actions";
import { dueDateFor, type SupplierRecord } from "@/lib/suppliers";
import type { Product } from "@/types/index";

interface Line {
  key: number;
  productId: string;
  quantity: string;
  unitCost: string;
}

interface PurchaseDrawerProps {
  /** Active suppliers to choose from */
  suppliers: SupplierRecord[];
  /** Stock products; the list is narrowed to the chosen shop */
  products: Product[];
  /** On a supplier's profile: the supplier is fixed */
  supplierId?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/**
 * New purchase order. Mount it only while open ({open && <PurchaseDrawer …/>}),
 * so the form starts fresh and "today" is read in the browser.
 */
export function PurchaseDrawer({
  suppliers,
  products,
  supplierId: fixedSupplier,
  onClose,
  onSaved,
}: PurchaseDrawerProps) {
  const { shops, shopId: topShop } = useApp();
  const [supplierId, setSupplierId] = useState(fixedSupplier ?? "");
  const [shopId, setShopId] = useState(topShop !== "all" ? topShop : "");
  const [date, setDate] = useState(todayLocal);
  const [lines, setLines] = useState<Line[]>([{ key: 1, productId: "", quantity: "", unitCost: "" }]);
  const [receivedNow, setReceivedNow] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const supplier = suppliers.find((s) => s.id === supplierId);
  const shopProducts = products
    .filter((p) => p.shopId === shopId && p.active)
    .sort((a, b) => a.name.localeCompare(b.name));
  const lineTotal = (l: Line) => (Number(l.quantity) || 0) * (Number(l.unitCost) || 0);
  const total = lines.reduce((s, l) => s + lineTotal(l), 0);

  const setLine = (key: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const filled = lines.filter((l) => l.productId);
    if (!supplier) return setError("Choose a supplier.");
    if (!shopId) return setError("Choose the shop the goods are for.");
    if (filled.length === 0) return setError("Add at least one product.");
    setError("");
    setSaving(true);
    const result = await createPurchase({
      supplierId: supplier.id,
      shopId,
      date,
      notes: (new FormData(e.currentTarget as HTMLFormElement).get("notes") as string) ?? "",
      receivedNow,
      lines: filled.map((l) => ({
        productId: l.productId,
        quantity: Number(l.quantity),
        unitCost: Number(l.unitCost),
      })),
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved(
      `${result.id} created for ${supplier.name} · ${formatCurrency(total)}${receivedNow ? " · goods added to stock" : ""}.`,
    );
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title="New purchase order"
      description="Order goods from a supplier. Stock goes up when the goods are received."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="purchase-form" disabled={saving}>
            {saving ? "Saving…" : receivedNow ? "Save & add to stock" : "Save purchase order"}
          </Button>
        </>
      }
    >
      <form id="purchase-form" noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Alert tone="danger">{error}</Alert>}

        <div className="grid gap-3 sm:grid-cols-2">
          {!fixedSupplier && (
            <SelectField
              label="Supplier"
              name="supplier"
              required
              full
              placeholder="Select supplier"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              options={suppliers.map((s) => ({ value: s.id, label: `${s.name} · ${s.paymentTerms}` }))}
            />
          )}
          <SelectField
            label="Shop (deliver to)"
            name="shop"
            required
            placeholder="Select shop"
            value={shopId}
            onChange={(e) => {
              setShopId(e.target.value);
              // Products belong to a shop, so start the lines again
              setLines([{ key: Date.now(), productId: "", quantity: "", unitCost: "" }]);
            }}
            options={shops.map((s) => ({ value: s.id, label: s.name }))}
          />
          <TextField
            label="Order date"
            name="date"
            type="date"
            required
            max={todayLocal()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        {/* Product lines */}
        <div className="flex flex-col gap-2">
          <p className="m-0 text-[13px] font-medium text-ink-2">
            Products <span className="text-red-600">*</span>
          </p>
          {!shopId ? (
            <p className="m-0 rounded-lg bg-gray-50 px-3 py-2.5 text-[13px] text-muted">Choose a shop first.</p>
          ) : (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)_64px_92px_28px] gap-2 text-xs text-muted">
                <span>Product</span>
                <span className="text-right">Qty</span>
                <span className="text-right">Cost (LKR)</span>
                <span />
              </div>
              {lines.map((l) => {
                const taken = new Set(lines.filter((x) => x.key !== l.key).map((x) => x.productId));
                return (
                  <div key={l.key} className="flex flex-col gap-0.5">
                    <div className="grid grid-cols-[minmax(0,1fr)_64px_92px_28px] items-center gap-2">
                      <select
                        aria-label="Product"
                        value={l.productId}
                        onChange={(e) => {
                          const p = shopProducts.find((x) => x.id === e.target.value);
                          // Start from the product's current cost price
                          setLine(l.key, { productId: e.target.value, unitCost: p ? String(p.purchasePrice) : "" });
                        }}
                        className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-2 text-sm"
                      >
                        <option value="">Select product</option>
                        {shopProducts
                          .filter((p) => !taken.has(p.id))
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.quantity} in stock)
                            </option>
                          ))}
                      </select>
                      <input
                        aria-label="Quantity"
                        type="number"
                        min={1}
                        step={1}
                        value={l.quantity}
                        onChange={(e) => setLine(l.key, { quantity: e.target.value })}
                        className="h-10 w-full rounded-lg border border-line-strong bg-surface px-2 text-right text-sm tabular-nums"
                      />
                      <input
                        aria-label="Cost price per unit"
                        type="number"
                        min={0}
                        step="0.01"
                        value={l.unitCost}
                        onChange={(e) => setLine(l.key, { unitCost: e.target.value })}
                        className="h-10 w-full rounded-lg border border-line-strong bg-surface px-2 text-right text-sm tabular-nums"
                      />
                      <button
                        type="button"
                        aria-label="Remove line"
                        disabled={lines.length === 1}
                        onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))}
                        className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-gray-100 hover:text-red-700 disabled:opacity-30"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    {lineTotal(l) > 0 && (
                      <p className="m-0 pr-9 text-right text-xs text-muted tabular-nums">
                        {formatCurrency(lineTotal(l))}
                      </p>
                    )}
                  </div>
                );
              })}
              <Button
                variant="ghost"
                size="sm"
                icon={<Plus className="size-4" aria-hidden="true" />}
                className="self-start"
                disabled={lines.length >= shopProducts.length}
                onClick={() =>
                  setLines((prev) => [...prev, { key: Date.now(), productId: "", quantity: "", unitCost: "" }])
                }
              >
                Add product
              </Button>
            </>
          )}
        </div>

        {/* Total and due date */}
        <div className="flex items-end justify-between gap-3 rounded-lg bg-brand-soft px-4 py-3">
          <div className="text-[13px] text-ink-2">
            {supplier ? (
              <>
                {supplier.paymentTerms}
                <br />
                <span className="text-muted">
                  Due {date ? formatDate(dueDateFor(supplier.paymentTerms, date)) : "—"}
                </span>
              </>
            ) : (
              <span className="text-muted">Choose a supplier to see the due date</span>
            )}
          </div>
          <div className="text-right">
            <p className="m-0 text-xs text-muted">Order total</p>
            <p className="m-0 text-xl font-bold tabular-nums">{formatCurrency(total)}</p>
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-line px-3.5 py-3 text-sm">
          <input
            type="checkbox"
            checked={receivedNow}
            onChange={(e) => setReceivedNow(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            <span className="font-medium">Goods already received</span>
            <span className="block text-xs text-muted">
              Adds the quantities to stock now. Leave unticked if the goods come later; use “Mark as received” then.
            </span>
          </span>
        </label>

        <TextAreaField
          label="Notes"
          name="notes"
          placeholder="Delivery instructions, invoice no. (optional)"
          rows={2}
        />
      </form>
    </Drawer>
  );
}