"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AlertTriangle, Minus, Plus, ScanBarcode, Trash2, X } from "lucide-react";
import { Alert, Button, SelectField, TextField, useApp } from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { ConfirmDialog } from "@/components/ui/Modal";
import { cn, formatCurrency } from "@/lib/utils";
import { todayLocal } from "@/lib/utils/dates";
import { saveSalesRecord } from "@/lib/sales/actions";
import { addPaymentMethod, removePaymentMethod } from "@/lib/sales/payment-methods";
import type { PaymentMethod, Product, ProductBarcode, SalePaymentMethod, Shop } from "@/types/index";


/** Selected payment: a method id, or SPLIT */
const SPLIT = "split";
const GROUP_LABELS: Record<PaymentMethod, string> = { cash: "Cash", card: "Card", other: "Other" };
const MAX_RESULTS = 8;

interface Line {
  productId: string;
  /** Kept as text while typing */
  quantity: string;
  unitPrice: string;
}

interface NewSaleDrawerProps {
  /** Stock products; the search is narrowed to the chosen shop's active products */
  products: Product[];
  /** Extra barcodes (the primary one is on the product) */
  barcodes: ProductBarcode[];
  shops: Shop[];
  /** The methods shown as buttons; managers can add (+) and remove (×) them here */
  paymentMethods: SalePaymentMethod[];
  /** Settings › Stock › "Allow negative stock". Off = can't sell more than is in stock. */
  allowNegativeStock?: boolean;
  onClose: () => void;
  onSaved: (message: string, warnings: string[]) => void;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const money = (n: number) => formatCurrency(n);
const qtyOf = (l: Line) => (/^\d+$/.test(l.quantity) ? Number(l.quantity) : NaN);
const priceOf = (l: Line) => (l.unitPrice.trim() === "" ? NaN : Number(l.unitPrice));
/** Empty = 0; anything else must be a number ≥ 0 */
const amountOf = (v: string) => (v.trim() === "" ? 0 : Number(v));

/**
 * One customer bill, entered item by item. Mount it only while open ({open && <NewSaleDrawer …/>}),
 * so the form starts fresh and "today" is read in the browser.
 */
export function NewSaleDrawer({ products, barcodes, shops, paymentMethods, allowNegativeStock = false, onClose, onSaved }: NewSaleDrawerProps) {
  const { visibleShops, shopId: topShop, can } = useApp();
  const canManageMethods = can("manage_settings");
  const shopOptions = useMemo(
    () => shops.filter((s) => visibleShops.some((v) => v.id === s.id)),
    [shops, visibleShops],
  );
  const [shopId, setShopId] = useState(() =>
    shopOptions.some((s) => s.id === topShop) ? topShop : shopOptions.length === 1 ? shopOptions[0].id : "",
  );
  const [today] = useState(todayLocal);
  const [date, setDate] = useState(today);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [searchNote, setSearchNote] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [methods, setMethods] = useState(paymentMethods);
  const defaultMethod = () => (methods.find((m) => m.group === "cash") ?? methods[0])?.id ?? SPLIT;
  const [payment, setPayment] = useState(defaultMethod);
  // "+" form for a new payment method
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newGroup, setNewGroup] = useState<PaymentMethod>("other");
  const [methodError, setMethodError] = useState("");
  const [methodBusy, setMethodBusy] = useState(false);
    /** The method waiting for "Are you sure?" */
  const [confirmRemove, setConfirmRemove] = useState<SalePaymentMethod | null>(null);
  const [splitCash, setSplitCash] = useState("");
  const [splitCard, setSplitCard] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<null | "draft" | "save">(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const shopProducts = useMemo(
    () => products.filter((p) => p.shopId === shopId && p.active),
    [products, shopId],
  );
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  /** Extra barcode value → product, for the chosen shop */
  const extraCodes = useMemo(() => {
    const ids = new Set(shopProducts.map((p) => p.id));
    return barcodes.filter((b) => b.active && ids.has(b.productId));
  }, [barcodes, shopProducts]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const extra = new Set(extraCodes.filter((b) => b.value.toLowerCase().includes(q)).map((b) => b.productId));
    return shopProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.barcode?.toLowerCase().includes(q) ||
          extra.has(p.id),
      )
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, MAX_RESULTS);
  }, [query, shopProducts, extraCodes]);

  /** A product whose code or barcode is exactly what was typed or scanned */
  const exactMatch = (value: string) => {
    const v = value.trim().toLowerCase();
    if (!v) return undefined;
    return (
      shopProducts.find((p) => p.code.toLowerCase() === v || p.barcode?.toLowerCase() === v) ??
      shopProducts.find((p) => p.id === extraCodes.find((b) => b.value.toLowerCase() === v)?.productId)
    );
  };

  const addProduct = (p: Product) => {
    if (!allowNegativeStock) {
      const inBill = qtyOf(lines.find((l) => l.productId === p.id) ?? { productId: "", quantity: "0", unitPrice: "" }) || 0;
      if (inBill + 1 > p.quantity) {
        setSearchNote(
          p.quantity <= 0
            ? `${p.name} is out of stock. Receive stock before selling it.`
            : `Only ${p.quantity.toLocaleString("en-LK")} of ${p.name} in stock — all already in this bill.`,
        );
        return;
      }
    }
    setLines((prev) =>
      prev.some((l) => l.productId === p.id)
        ? prev.map((l) => (l.productId === p.id ? { ...l, quantity: String((qtyOf(l) || 0) + 1) } : l))
        : [...prev, { productId: p.id, quantity: "1", unitPrice: String(p.sellingPrice) }],
    );
    setQuery("");
    setActive(0);
    setSearchNote("");
    searchRef.current?.focus();
  };

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && results.length) {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length) {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === "Escape" && query) {
      // Clear the search first; a second Escape closes the drawer
      e.preventDefault();
      setQuery("");
    } else if (e.key === "Enter") {
      e.preventDefault();
      // A scanner types the barcode and presses Enter: add an exact code/barcode match straight away
      const exact = exactMatch(query);
      if (exact) return addProduct(exact);
      if (results.length) return addProduct(results[Math.min(active, results.length - 1)]);
      if (query.trim()) setSearchNote(`No product at this shop with code or barcode “${query.trim()}”.`);
    }
  };

  const setLine = (productId: string, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.productId === productId ? { ...l, ...patch } : l)));

  // ---- totals and checks ----
  const lineInvalid = (l: Line) => !(qtyOf(l) >= 1) || !(priceOf(l) >= 0);
  const total = round2(lines.reduce((s, l) => s + (lineInvalid(l) ? 0 : qtyOf(l) * priceOf(l)), 0));

  const cashIn = amountOf(splitCash);
  const cardIn = amountOf(splitCard);
  const splitOther = round2(total - cashIn - cardIn);
  const splitError =
    payment !== SPLIT
      ? ""
      : !(cashIn >= 0) || !(cardIn >= 0)
        ? "Cash and card can't be negative."
        : splitOther < 0
          ? "Cash and card add up to more than the bill total."
          : "";
  const selectedMethod = methods.find((m) => m.id === payment);
  const amounts =
    payment === SPLIT
      ? { cash: round2(cashIn), card: round2(cardIn), other: splitOther }
      : {
          cash: selectedMethod?.group === "cash" ? total : 0,
          card: selectedMethod?.group === "card" ? total : 0,
          other: selectedMethod?.group === "other" ? total : 0,
        };
  const methodName = payment === SPLIT ? "Split" : (selectedMethod?.name ?? "");
  const dateError = !date ? "Choose a sales date." : date > today ? "The sales date can't be in the future." : "";
  const invalid =
    !shopId ||
    lines.length === 0 ||
    lines.some(lineInvalid) ||
    (!allowNegativeStock && lines.some((l) => qtyOf(l) > (byId.get(l.productId)?.quantity ?? 0))) ||
    !methodName ||
    Boolean(splitError) ||
    Boolean(dateError);

  async function addMethod() {
    setMethodError("");
    setMethodBusy(true);
    const result = await addPaymentMethod(newName, newGroup);
    setMethodBusy(false);
    if (!result.ok) return setMethodError(result.error);
    setMethods((prev) => [...prev, result.method]);
    setPayment(result.method.id);
    setAdding(false);
    setNewName("");
    setNewGroup("other");
  }

  async function removeMethod(m: SalePaymentMethod) {
    setMethodError("");
    setMethodBusy(true);
    const result = await removePaymentMethod(m.id);
    setMethodBusy(false);
    if (!result.ok) return setMethodError(result.error);
    const rest = methods.filter((x) => x.id !== m.id);
    setMethods(rest);
    if (payment === m.id) setPayment((rest.find((x) => x.group === "cash") ?? rest[0])?.id ?? SPLIT);
  }

  async function save(submit: boolean) {
    if (invalid) return;
    setError("");
    setSaving(submit ? "save" : "draft");
    const result = await saveSalesRecord({
      shopId,
      date,
      ...amounts,
      method: methodName,
      notes: notes.trim(),
      kind: "Bill",
      submit,
      lines: lines.map((l) => ({ productId: l.productId, quantity: qtyOf(l), unitPrice: priceOf(l) })),
    });
    setSaving(null);
    if (!result.ok) return setError(result.error);
    onSaved(`${result.id} ${submit ? "saved" : "saved as draft"} — ${money(total)}`, result.warnings ?? []);
  }

  const inputClass =
    "h-9 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-2 text-right text-sm tabular-nums";

  return (
    <Drawer
      open
      wide
      onClose={onClose}
      title="New sale"
      description="One customer bill. Stock is deducted when you save."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="secondary" disabled={invalid || saving !== null} onClick={() => save(false)}>
            {saving === "draft" ? "Saving…" : "Save as draft"}
          </Button>
          <Button disabled={invalid || saving !== null} onClick={() => save(true)}>
            {saving === "save" ? "Saving…" : "Save sale"}
          </Button>
        </>
      }
    >
      <div className="flex h-full min-h-[480px] flex-col gap-3">
        {error && <Alert tone="danger">{error}</Alert>}

        <div className="grid shrink-0 grid-cols-2 gap-3">
          <SelectField
            label="Shop"
            name="shop"
            required
            placeholder="Select shop"
            value={shopId}
            onChange={(e) => {
              setShopId(e.target.value);
              // Products belong to a shop, so start the bill again
              setLines([]);
              setQuery("");
            }}
            options={shopOptions.map((s) => ({ value: s.id, label: s.name }))}
          />
          <TextField
            label="Sale date"
            name="date"
            type="date"
            required
            max={today}
            value={date}
            error={dateError || undefined}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        {/* Scan or search */}
        <div className="relative shrink-0">
          <label htmlFor="sale-search" className="mb-1 block text-[13px] font-medium text-ink-2">
            Scan or search
          </label>
          <div className="relative">
            <ScanBarcode aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="sale-search"
              ref={searchRef}
              autoFocus
              autoComplete="off"
              disabled={!shopId}
              value={query}
              placeholder={shopId ? "Barcode, code or product name" : "Choose a shop first"}
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls="sale-search-results"
              aria-activedescendant={results.length ? `sale-result-${active}` : undefined}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
                setSearchNote("");
              }}
              onKeyDown={onSearchKey}
              className="h-10 w-full rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm disabled:bg-gray-50"
            />
          </div>
          {searchNote && <p className="m-0 mt-1 text-xs text-red-700">{searchNote}</p>}
          {query.trim() && (
            <ul
              id="sale-search-results"
              role="listbox"
              aria-label="Products"
              className="absolute left-0 right-0 top-full z-20 m-0 mt-1 list-none overflow-hidden rounded-lg border border-line bg-surface p-1 shadow-lg"
            >
              {results.length === 0 ? (
                <li className="px-3 py-2 text-[13px] text-muted">No matching products at this shop.</li>
              ) : (
                results.map((p, i) => (
                  <li
                    key={p.id}
                    id={`sale-result-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addProduct(p);
                    }}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-sm",
                      i === active && "bg-gray-100",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{p.name}</span>
                      <span className="block text-xs text-muted">{p.code}</span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="block">{money(p.sellingPrice)}</span>
                      <span className={cn("block text-xs", p.quantity <= 0 ? "font-medium text-red-700" : "text-muted")}>
                        {p.quantity <= 0 ? "Out of stock" : `${p.quantity.toLocaleString("en-LK")} in stock`}
                      </span>
                    </span>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        {/* Lines: this part scrolls, the rest stays put */}
        <div className="flex min-h-[120px] flex-1 flex-col overflow-hidden rounded-lg border border-line">
          <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_104px_92px_88px] gap-2 border-b border-line bg-gray-50 px-3 py-2 text-xs font-medium text-muted">
            <span>Product</span>
            <span className="text-center">Qty</span>
            <span className="text-right">Price</span>
            <span className="text-right">Total</span>
          </div>
          {lines.length === 0 ? (
            <p className="m-0 flex flex-1 items-center justify-center px-3 py-6 text-center text-[13px] text-muted">
              Scan a barcode or search to add products.
            </p>
          ) : (
            <ul className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0">
              {lines.map((l) => {
                const p = byId.get(l.productId);
                const qty = qtyOf(l);
                const price = priceOf(l);
                const short = p && qty > p.quantity;
                return (
                  <li key={l.productId} className="border-b border-gray-100 px-3 py-2 last:border-b-0">
                    <div className="grid grid-cols-[minmax(0,1fr)_104px_92px_88px] items-center gap-2">
                      <div className="flex min-w-0 items-start gap-1.5">
                        <button
                          type="button"
                          aria-label={`Remove ${p?.name ?? "product"}`}
                          onClick={() => setLines((prev) => prev.filter((x) => x.productId !== l.productId))}
                          className="-ml-1 flex size-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-gray-100 hover:text-red-700"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium" title={p?.name}>{p?.name}</span>
                          <span className="block text-xs text-muted">{p?.code}</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <StepButton
                          label="One less"
                          disabled={!(qty > 1)}
                          onClick={() => setLine(l.productId, { quantity: String(qty - 1) })}
                        >
                          <Minus className="size-3.5" />
                        </StepButton>
                        <input
                          aria-label={`Quantity of ${p?.name}`}
                          inputMode="numeric"
                          value={l.quantity}
                          onChange={(e) => setLine(l.productId, { quantity: e.target.value.replace(/[^\d]/g, "") })}
                          aria-invalid={!(qty >= 1) || undefined}
                          className={cn(inputClass, "px-1 text-center", !(qty >= 1) && "border-red-400")}
                        />
                        <StepButton
                          label="One more"
                          disabled={!allowNegativeStock && !!p && (qty || 0) >= p.quantity}
                          onClick={() => setLine(l.productId, { quantity: String((qty || 0) + 1) })}
                        >
                          <Plus className="size-3.5" />
                        </StepButton>
                      </div>
                      <input
                        aria-label={`Unit price of ${p?.name}`}
                        type="number"
                        min={0}
                        step="0.01"
                        value={l.unitPrice}
                        onChange={(e) => setLine(l.productId, { unitPrice: e.target.value })}
                        aria-invalid={!(price >= 0) || undefined}
                        className={cn(inputClass, !(price >= 0) && "border-red-400")}
                      />
                      <span className="text-right text-sm font-medium tabular-nums">
                        {lineInvalid(l) ? "–" : (qty * price).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    {short && (
                      <p
                        className={cn(
                          "m-0 mt-1 flex items-center gap-1 pl-6 text-xs font-medium",
                          allowNegativeStock ? "text-amber-700" : "text-red-700",
                        )}
                      >
                        <AlertTriangle aria-hidden className="size-3.5" />
                        Only {Math.max(0, p.quantity).toLocaleString("en-LK")} in stock
                        {!allowNegativeStock && " — lower the quantity to save"}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Totals and payment */}
        <div className="flex shrink-0 flex-col gap-2.5 rounded-lg bg-brand-soft px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div role="radiogroup" aria-label="Payment" className="flex flex-wrap gap-1">
              {[...methods.map((m) => ({ id: m.id, label: m.name, method: m })), { id: SPLIT, label: "Split", method: null }].map(
                ({ id, label, method }) => {
                  const removable = canManageMethods && method && !method.builtIn;
                  const selected = payment === id;
                  return (
                    <div
                      key={id}
                      className={cn(
                        "flex h-8 items-center overflow-hidden rounded-md border text-[13px] font-medium",
                        selected ? "border-brand bg-brand text-white" : "border-line-strong bg-surface text-ink-2",
                      )}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        title={method ? `Counts as ${GROUP_LABELS[method.group].toLowerCase()} sales` : "Part cash, part card, rest other"}
                        onClick={() => setPayment(id)}
                        className={cn("h-full px-2.5", !selected && "hover:bg-gray-50", removable && "pr-1.5")}
                      >
                        {label}
                      </button>
                      {removable && (
                        <button
                          type="button"
                          aria-label={`Remove ${label}`}
                          title={`Remove ${label}`}
                          disabled={methodBusy}
                          onClick={() => setConfirmRemove(method)}
                          className={cn(
                            "flex h-full items-center pl-0.5 pr-1.5 disabled:opacity-40",
                            selected ? "text-white/80 hover:text-white" : "text-muted hover:text-red-700",
                          )}
                        >
                          <X className="size-3.5" />
                        </button>
                      )}
                    </div>
                  );
                },
              )}
              {canManageMethods && !adding && (
                <button
                  type="button"
                  aria-label="Add payment method"
                  title="Add payment method"
                  onClick={() => {
                    setAdding(true);
                    setMethodError("");
                  }}
                  className="flex size-8 items-center justify-center rounded-md border border-dashed border-line-strong bg-surface text-ink-2 hover:bg-gray-50"
                >
                  <Plus className="size-4" />
                </button>
              )}
            </div>
            <div className="shrink-0 whitespace-nowrap text-right">
              <p className="m-0 text-xs text-muted">Bill total</p>
              <p className="m-0 text-xl font-bold tabular-nums">{money(total)}</p>
            </div>
          </div>

          {adding && (
            <div className="flex flex-wrap items-end gap-2 text-[13px]">
              <label className="flex min-w-[140px] flex-1 flex-col gap-1 text-xs text-muted">
                New payment method
                <input
                  autoFocus
                  value={newName}
                  maxLength={30}
                  placeholder="e.g. Bank transfer"
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addMethod();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      setAdding(false);
                    }
                  }}
                  className="h-9 w-full rounded-lg border border-line-strong bg-surface px-2 text-sm text-ink"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted">
                Counts as
                <select
                  value={newGroup}
                  onChange={(e) => setNewGroup(e.target.value as PaymentMethod)}
                  className="h-9 rounded-lg border border-line-strong bg-surface px-2 text-sm text-ink"
                >
                  <option value="cash">Cash sales</option>
                  <option value="card">Card sales</option>
                  <option value="other">Other sales</option>
                </select>
              </label>
              <Button size="sm" disabled={methodBusy || newName.trim() === ""} onClick={addMethod}>
                {methodBusy ? "Adding…" : "Add"}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            </div>
          )}
          {methodError && <p className="m-0 text-xs font-medium text-red-700">{methodError}</p>}

          {payment === SPLIT && (
            <div className="grid grid-cols-3 items-end gap-2 text-[13px]">
              <AmountInput label="Cash" value={splitCash} max={total} onChange={setSplitCash} />
              <AmountInput label="Card" value={splitCard} max={total} onChange={setSplitCard} />
              <div className="min-w-0">
                <p className="m-0 mb-1 text-xs text-muted">Other</p>
                <p
                  className={cn(
                    "m-0 flex h-9 min-w-0 items-center justify-end overflow-hidden rounded-lg bg-surface/60 px-2 tabular-nums",
                    splitOther < 0 && "text-red-700",
                  )}
                >
                  <span className="truncate">
                    {splitOther < 0 ? "–" : splitOther.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </p>
              </div>
              {splitError && <p className="col-span-3 m-0 text-xs font-medium text-red-700">{splitError}</p>}
            </div>
          )}
        </div>

        <TextField
          label="Notes"
          name="notes"
          placeholder="Reason for a price change… (optional)"
          maxLength={500}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <ConfirmDialog
        open={confirmRemove !== null}
        onClose={() => setConfirmRemove(null)}
        onConfirm={() => confirmRemove && removeMethod(confirmRemove)}
        title={`Remove “${confirmRemove?.name ?? ""}”?`}
        message="It won't show on new sales any more. Sales already saved with it keep the name."
        confirmLabel="Remove"
        danger
      />
    </Drawer>
  );
}

function StepButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-7 shrink-0 items-center justify-center rounded-md border border-line-strong bg-surface text-ink-2 hover:bg-gray-50 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/**
 * Money input for the split payment. Accepts digits and up to 2 decimals only,
 * and never more than `max` (the bill total), so it can't grow into huge numbers.
 */
function AmountInput({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: string;
  max: number;
  onChange: (v: string) => void;
}) {
  const bad = value.trim() !== "" && !(Number(value) >= 0);
  const handle = (raw: string) => {
    const cleaned = raw.replace(/[^\d.]/g, "");
    if (!/^\d{0,9}(\.\d{0,2})?$/.test(cleaned)) return; // ignore keystrokes that break the format
    onChange(cleaned !== "" && Number(cleaned) > max ? String(max) : cleaned);
  };
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">
      {label}
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder="0.00"
        title={`Up to ${max.toLocaleString("en-LK", { minimumFractionDigits: 2 })}`}
        value={value}
        onChange={(e) => handle(e.target.value)}
        aria-invalid={bad || undefined}
        className={cn(
          "h-9 w-full rounded-lg border border-line-strong bg-surface px-2 text-right text-sm tabular-nums text-ink",
          bad && "border-red-400",
        )}
      />
    </label>
  );
}