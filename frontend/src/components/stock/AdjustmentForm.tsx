"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { createAdjustment } from "@/lib/stock/actions";
import { ADJUSTMENT_REASONS, formatChange, formatQty, nextId } from "@/lib/stock";
import type { Business, Shop } from "@/types";
import type { AdjustmentType, Product, StockAdjustment } from "@/types/index";

const TYPES: AdjustmentType[] = ["Stock In", "Stock Out", "Correction"];
const DEFAULT_REASON: Record<AdjustmentType, string> = {
  "Stock In": "Purchase received",
  "Stock Out": "Damaged",
  Correction: "Stock count",
};

const inputCls =
  "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function AdjustmentForm({
  products,
  adjustments,
  shops,
  initialProductId,
  plain = false,
  onSaved,
  onCancel,
}: {
  products: Product[];
  adjustments: StockAdjustment[];
  businesses: Business[];
  shops: Shop[];
  /** Pre-select a product, e.g. from /stock/adjustments?product=PRD-0002 */
  initialProductId?: string;
  /** Inside a drawer: no box or "New adjustment" heading (the drawer has its own). */
  plain?: boolean;
  /** Called after a successful save with the success message, e.g. to close the drawer. */
  onSaved?: (message: string) => void;
  /** Shows a Cancel button next to Save (used in the drawer). */
  onCancel?: () => void;
}) {
  const router = useRouter();
  const initial = products.find((p) => p.id === initialProductId);

  const [shopId, setShopId] = useState(initial?.shopId ?? shops[0]?.id ?? "");
  const [productId, setProductId] = useState(initial?.id ?? "");
  const [type, setType] = useState<AdjustmentType>("Stock In");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState(DEFAULT_REASON["Stock In"]);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const shopProducts = useMemo(
    () => products.filter((p) => p.shopId === shopId && p.active).sort((a, b) => a.name.localeCompare(b.name)),
    [products, shopId],
  );
  const product = shopProducts.find((p) => p.id === productId) ?? shopProducts[0];
  const previous = product?.quantity ?? 0;
  const qty = quantity === "" ? NaN : Number(quantity);
  const valid = Number.isInteger(qty) && qty >= 0;

  const change = !valid ? 0 : type === "Stock In" ? qty : type === "Stock Out" ? -qty : qty - previous;
  const newQuantity = previous + change;

  let problem: string | null = null;
  if (!product) problem = "This shop has no active products.";
  else if (quantity !== "" && !valid) problem = "Quantity must be a whole number.";
  else if (valid && type !== "Correction" && qty === 0) problem = "Enter a quantity above 0.";
  else if (valid && newQuantity < 0) problem = `Only ${previous} in stock.`;
  else if (valid && type === "Correction" && change === 0) problem = "Same as current stock — nothing to adjust.";

  const changeType = (t: AdjustmentType) => {
    setType(t);
    setReason(DEFAULT_REASON[t]);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!product || !valid || problem) {
      setError(problem ?? "Enter a quantity.");
      return;
    }
    setError(null);
    setSaving(true);
    const result = await createAdjustment({ productId: product.id, type, quantity: qty, reason, reference, notes });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    const message = `${result.id} saved — ${product.name} is now ${formatQty(newQuantity)}.`;
    if (onSaved) onSaved(message);
    else setNotice(message);
    setQuantity("");
    setReference("");
    setNotes("");
    router.refresh();
  };

  return (
      <form onSubmit={save} noValidate className={cn("flex flex-col gap-3.5", plain && "min-h-full")}>
        <div
        role="group"
        aria-labelledby="new-adjustment-title"
        className={cn(
          "m-0 flex min-w-0 flex-col gap-3.5",
          plain && "flex-1",
          plain ? "border-0 p-0" : "rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in p-5",
        )}
      >
        <h2 id="new-adjustment-title" className={plain ? "sr-only" : "m-0 text-base font-semibold"}>
          New adjustment
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Adjustment ID">
            <input
              readOnly
              value={`${nextId(
                "ADJ",
                adjustments.map((a) => a.id),
                4,
              )} (auto)`}
              className="h-10 rounded-lg border border-line bg-gray-50 px-3 text-sm text-muted"
            />
          </Field>
          <Field label="Business / Shop *">
            <select
              value={shopId}
              onChange={(e) => {
                setShopId(e.target.value);
                setProductId("");
              }}
              className={inputCls}
            >
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Product *">
          <select
            value={product?.id ?? ""}
            onChange={(e) => setProductId(e.target.value)}
            className={inputCls}
            disabled={!shopProducts.length}
          >
            {shopProducts.length === 0 && <option value="">No products in this shop</option>}
            {shopProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
          Adjustment type *
          <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={type === t}
                onClick={() => changeType(t)}
                className={cn(
                  "h-8 rounded-md border-0 text-[13px]",
                  type === t ? "bg-white font-semibold text-gray-900 shadow-sm" : "bg-transparent text-muted",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Previous qty">
            <input
              readOnly
              value={formatQty(previous)}
              className="h-10 rounded-lg border border-line bg-gray-50 px-3 text-right text-sm tabular-nums text-muted"
            />
          </Field>
          <Field label={type === "Correction" ? "Counted qty *" : "Quantity *"}>
            <input
              type="number"
              min={0}
              step={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={cn(inputCls, "text-right tabular-nums", problem && quantity !== "" && "border-red-400")}
            />
          </Field>
          <div className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
            New quantity
            <output
              className={cn(
                "flex h-10 items-center justify-between rounded-lg bg-brand-soft px-3 tabular-nums",
                newQuantity < 0 && "text-red-700",
              )}
            >
              <span className="text-xs font-normal text-muted">{valid ? formatChange(change) : ""}</span>
              <span className="text-lg font-bold">{valid ? formatQty(newQuantity) : "—"}</span>
            </output>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Reason *">
            <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
              {ADJUSTMENT_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
          <Field label="Reference number">
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="PO / transfer no."
              className={inputCls}
            />
          </Field>
        </div>

        <Field label="Notes" className={plain ? "flex-1" : undefined}>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-16 flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </Field>
        </div>
      

      {problem && quantity !== "" && !error && <p className="m-0 text-[13px] text-red-700">{problem}</p>}
      {error && (
        <p role="alert" className="m-0 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="m-0 rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-800"
        >
          {notice}
        </p>
      )}

      <div className="flex justify-end gap-2.5 pt-1">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={saving || !product} className={onCancel ? undefined : "w-full"}>
          {saving ? "Saving…" : "Save adjustment"}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-[13px] font-medium text-gray-700", className)}>
      {label}
      {children}
    </label>
  );
}