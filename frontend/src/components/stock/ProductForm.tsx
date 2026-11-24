"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { guessFormat, validateBarcode } from "@/lib/stock/barcode";
import { createProduct, updateProduct } from "@/lib/stock/actions";
import {
  CATEGORIES,
  MAX_IMAGE_BYTES,
  UNITS,
  businessPrefix,
  formatDateTime,
  formatQty,
  marginPct,
  nextId,
  nextInternalBarcode,
} from "@/lib/stock";
import type { Business, CurrentUser, Shop } from "@/types";
import type { Product, ProductBarcode, ProductInput } from "@/types/index";
import { BarcodeSvg } from "./BarcodeSvg";

type CheckType = "ok" | "warn" | "err";

interface FormState {
  code: string;
  name: string;
  category: string;
  unit: string;
  barcode: string;
  description: string;
  purchasePrice: string;
  sellingPrice: string;
  reorderLevel: string;
  initialQuantity: string;
  shopId: string;
  active: "true" | "false";
}

const num = (v: string) => {
  const x = parseFloat(v);
  return Number.isNaN(x) ? 0 : x;
};

const inputCls =
  "h-11 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const numberCls = `${inputCls} text-right tabular-nums`;

function blankForm(shopId: string, category = ""): FormState {
  return {
    code: "",
    name: "",
    category,
    unit: "Piece",
    barcode: "",
    description: "",
    purchasePrice: "",
    sellingPrice: "",
    reorderLevel: "",
    initialQuantity: "0",
    shopId,
    active: "true",
  };
}

export function ProductForm({
  businesses,
  shops,
  products,
  barcodes,
  currentUser,
  product,
}: {
  businesses: Business[];
  shops: Shop[];
  /** All products, for the unique-code check and the next ID */
  products: Product[];
  /** All registered barcodes, for the unique-barcode check */
  barcodes: ProductBarcode[];
  currentUser: CurrentUser;
  /** Pass a product to edit it; leave out to add a new one. */
  product?: Product;
}) {
  const isEdit = !!product;
  const router = useRouter();
  const lookup = useMemo(
    () => ({
      businessName: (businessId: string) => businesses.find((business) => business.id === businessId)?.name ?? "RetailCore",
      shopLabel: (shopId: string) => {
        const shop = shops.find((item) => item.id === shopId);
        return shop?.name ?? shopId;
      },
    }),
    [businesses, shops],
  );

  const [form, setForm] = useState<FormState>(() =>
    product
      ? {
          code: product.code,
          name: product.name,
          category: product.category,
          unit: product.unit,
          barcode: product.barcode ?? "",
          description: product.description ?? "",
          purchasePrice: String(product.purchasePrice),
          sellingPrice: String(product.sellingPrice),
          reorderLevel: String(product.reorderLevel),
          initialQuantity: String(product.quantity),
          shopId: product.shopId,
          active: product.active ? "true" : "false",
        }
      : blankForm(shops[0]?.id ?? ""),
  );
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!image) return setPreview(null);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const set =
    (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const purchase = num(form.purchasePrice);
  const selling = num(form.sellingPrice);
  const margin = marginPct(purchase, selling);
  const barcode = form.barcode.trim();
  const barcodeFormat = guessFormat(barcode);
  const categories = Array.from(new Set([...CATEGORIES, ...(product ? [product.category] : [])]));

  const generateBarcode = () => {
    const shop = shops.find((s) => s.id === form.shopId);
    const prefix = businessPrefix(shop ? lookup.businessName(shop.businessId) : "RetailCore");
    const taken = [...barcodes.map((b) => b.value), ...products.map((p) => p.barcode ?? "")];
    setForm((f) => ({ ...f, barcode: nextInternalBarcode(prefix, taken) }));
  };

  const checks = useMemo(() => {
    const list: { type: CheckType; text: string }[] = [];
    const add = (type: CheckType, text: string) => list.push({ type, text });

    const code = form.code.trim().toLowerCase();
    if (!code) add("err", "Enter a product code");
    else if (products.some((p) => p.id !== product?.id && p.code.toLowerCase() === code))
      add("err", "Another product already uses this code");
    else add("ok", "Product code is unique");

    if (!form.name.trim()) add("err", "Enter a product name");
    if (!form.category) add("err", "Choose a category");

    if (form.purchasePrice === "" || form.sellingPrice === "") add("err", "Enter purchase and selling prices");
    else if (selling < purchase) add("err", "Selling price is below the purchase price");
    else if (selling === purchase) add("warn", "Selling price equals purchase price — no margin");
    else add("ok", "Selling price is above purchase price");

    if (form.reorderLevel === "") add("err", "Enter a reorder level");

    if (!barcode) add("warn", "Barcode not set yet — generate or scan one");
    else {
      const err = validateBarcode(barcode, barcodeFormat);
      const used =
        barcodes.some((b) => b.value === barcode && b.productId !== product?.id) ||
        products.some((p) => p.barcode === barcode && p.id !== product?.id);
      if (err) add("err", err);
      else if (used) add("err", "Another product already uses this barcode");
      else add("ok", `Barcode is a valid ${barcodeFormat}`);
    }

    if (!isEdit && (!Number.isInteger(num(form.initialQuantity)) || num(form.initialQuantity) < 0)) {
      add("err", "Initial stock must be a whole number, 0 or more");
    }
    return list;
  }, [form, products, barcodes, product, purchase, selling, barcode, barcodeFormat, isEdit]);

  const errors = checks.filter((c) => c.type === "err").length;

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (f && f.size > MAX_IMAGE_BYTES) {
      setError("Image is larger than 5 MB.");
      e.target.value = "";
      return;
    }
    setError(null);
    setImage(f);
  };

  const save = async (addAnother: boolean) => {
    setNotice(null);
    if (errors > 0) {
      setError("Fix the items marked in red before saving.");
      return;
    }
    setError(null);
    setSaving(true);
    const input: ProductInput = {
      code: form.code,
      name: form.name,
      category: form.category,
      unit: form.unit,
      barcode: form.barcode,
      description: form.description,
      purchasePrice: purchase,
      sellingPrice: selling,
      reorderLevel: Math.round(num(form.reorderLevel)),
      initialQuantity: Math.round(num(form.initialQuantity)),
      shopId: form.shopId,
      active: form.active === "true",
      image,
    };
    try {
      const result = product ? await updateProduct(product.id, input) : await createProduct(input);
      setSaving(false);
      if (!result.ok) return setError(result.error);
      if (addAnother) {
        setForm(blankForm(form.shopId, form.category));
        setImage(null);
        setNotice(`Saved ${input.name} as ${result.id}. Add the next product.`);
        router.refresh();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      router.push(`/stock/products/${result.id}`);
      router.refresh();
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error ? err.message : "Couldn't save the product. Try again.");
    }
  };

  return (
    <div className="flex flex-wrap items-start gap-5">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save(false);
        }}
        className="flex min-w-0 flex-[999_1_520px] flex-col gap-5"
      >
        {notice && (
          <p role="status" className="m-0 rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-800">
            {notice}
          </p>
        )}

        <FormSection title="Product information">
          <Field label="Product ID">
            <input
              readOnly
              value={product ? product.id : `${nextId("PRD", products.map((p) => p.id), 4)} (auto)`}
              className="h-11 rounded-lg border border-line bg-gray-50 px-3 text-sm text-muted"
            />
          </Field>
          <Field label="Product code / SKU *">
            <input value={form.code} onChange={set("code")} placeholder="e.g. SM-DRY-0412" className={inputCls} />
          </Field>
          <Field label="Product name *">
            <input value={form.name} onChange={set("name")} placeholder="Product name" className={inputCls} />
          </Field>
          <Field label="Category *">
            <select value={form.category} onChange={set("category")} className={inputCls}>
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Unit of measurement">
            <select value={form.unit} onChange={set("unit")} className={inputCls}>
              {UNITS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
            <label htmlFor="barcode">Barcode</label>
            <div className="flex gap-2">
              <input
                id="barcode"
                value={form.barcode}
                onChange={set("barcode")}
                placeholder="Scan or enter barcode"
                className={cn(inputCls, "min-w-0 flex-1 font-mono")}
              />
              <button
                type="button"
                onClick={generateBarcode}
                className="h-11 rounded-lg border border-gray-300 bg-white px-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Generate
              </button>
            </div>
          </div>
          <div className="col-span-full">
            <Field label="Description">
              <textarea
                rows={3}
                value={form.description}
                onChange={set("description")}
                placeholder="Short description shown on labels and reports"
                className="resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </Field>
          </div>
        </FormSection>

        <FormSection title="Pricing & stock">
          <Field label="Purchase price (LKR) *">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.purchasePrice} onChange={set("purchasePrice")} className={numberCls} />
          </Field>
          <Field label="Selling price (LKR) *">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.sellingPrice} onChange={set("sellingPrice")} className={numberCls} />
          </Field>
          <div className="flex flex-col justify-end gap-1 rounded-lg bg-brand-soft px-3.5 py-3">
            <span className="text-[13px] font-medium text-gray-700">Margin (on cost)</span>
            <output className={cn("text-2xl font-bold tabular-nums", margin < 0 && "text-red-700")}>
              {purchase > 0 ? `${margin.toFixed(1)}%` : "—"}
            </output>
            <span className="text-xs text-muted">
              {purchase > 0 && selling > 0
                ? `LKR ${(selling - purchase).toFixed(2)} per ${form.unit.toLowerCase()}`
                : "Enter both prices"}
            </span>
          </div>
          <Field label="Reorder level *" hint="Alert when stock falls to this">
            <input type="number" min={0} step={1} value={form.reorderLevel} onChange={set("reorderLevel")} className={numberCls} />
          </Field>
          {isEdit ? (
            <Field label="Current stock" hint="Change stock through a stock adjustment">
              <div className="flex h-11 items-center justify-between rounded-lg border border-line bg-gray-50 px-3 text-sm">
                <span className="font-semibold tabular-nums">{formatQty(product.quantity)}</span>
                <Link href={`/stock/adjustments?product=${product.id}`} className="text-[13px] font-medium text-brand">
                  Adjust stock
                </Link>
              </div>
            </Field>
          ) : (
            <Field label="Initial stock quantity" hint="Logged as opening stock">
              <input type="number" min={0} step={1} value={form.initialQuantity} onChange={set("initialQuantity")} className={numberCls} />
            </Field>
          )}
          <Field label="Business / Shop *">
            <select value={form.shopId} onChange={set("shopId")} className={inputCls}>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {lookup.shopLabel(s.id)}
                </option>
              ))}
            </select>
          </Field>
        </FormSection>

        {error && (
          <p role="alert" className="m-0 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </p>
        )}

        <FormActions
          cancelHref={product ? `/stock/products/${product.id}` : "/stock/products"}
          submitLabel={isEdit ? "Save changes" : "Save product"}
          draftLabel={isEdit ? undefined : "Save & add another"}
          onDraft={() => {
            if (!saving) save(true);
          }}
          submitting={saving}
        />
      </form>

      <aside aria-label="Record info and checks" className="flex flex-[1_1_300px] flex-col gap-4">
        <Card>
          <h2 className="m-0 mb-3 text-[15px] font-semibold">Record info</h2>
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Row label="Created date" value={product ? formatDateTime(product.createdAt) : "On save"} />
            <Row label="Created by" value={product ? product.createdBy : `${currentUser.fullName} (${currentUser.role})`} />
          </dl>
        </Card>

        <Card>
          <h2 className="m-0 mb-3 text-[15px] font-semibold">Before saving</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {checks.map((c) => (
              <li
                key={c.text}
                className={cn(
                  "flex items-start gap-2.5 text-[13px]",
                  c.type === "err" && "text-red-700",
                  c.type === "warn" && "text-amber-800",
                )}
              >
                <CheckIcon type={c.type} />
                <span>{c.text}</span>
              </li>
            ))}
          </ul>
        </Card>
        <FormSection title="Image & status" columns={1}>
          <Field label="Product image">
            <span
              className={cn(
                "relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed p-6 text-center",
                image ? "border-brand bg-brand-soft" : "border-gray-300 bg-gray-50 hover:bg-gray-100",
              )}
            >
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="h-20 w-20 rounded-lg object-cover" />
              ) : (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="9" cy="10" r="2" />
                  <path d="M21 16l-5-5-9 9" />
                </svg>
              )}
              <span className="text-sm font-semibold text-brand">{image ? image.name : "Click to upload"}</span>
              <span className="text-xs text-muted">PNG or JPG · up to 5 MB</span>
              <input type="file" accept="image/png,image/jpeg" onChange={handleImage} className="absolute inset-0 cursor-pointer opacity-0" />
            </span>
          </Field>
          <Field label="Product status" hint="Inactive products are hidden from sales and stock counts">
            <select value={form.active} onChange={set("active")} className={inputCls}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </Field>
        </FormSection>

        {barcode && !validateBarcode(barcode, barcodeFormat) && (
          <Card>
            <h2 className="m-0 mb-3 text-[15px] font-semibold">Barcode preview</h2>
            <div className="flex justify-center rounded-lg border border-line bg-white p-3">
              <BarcodeSvg value={barcode} format={barcodeFormat} module={1} height={56} />
            </div>
          </Card>
        )}
      </aside>
    </div>
  );
}

/* ---------- Small local building blocks ---------- */
function FormSection({
  title,
  columns = 2,
  children,
}: {
  title: string;
  /** 1 for narrow places like the side panel; 2 (default) for the main form. */
  columns?: 1 | 2;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="m-0 mb-4 text-base font-semibold text-gray-900">{title}</h2>
      <div className={cn("grid grid-cols-1 gap-4", columns === 2 && "sm:grid-cols-2")}>{children}</div>
    </section>
  );
}

function FormActions({
  cancelHref,
  submitLabel,
  draftLabel,
  onDraft,
  submitting,
}: {
  cancelHref: string;
  submitLabel: string;
  draftLabel?: string;
  onDraft?: () => void;
  submitting: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <Link href={cancelHref} className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
        Cancel
      </Link>
      {draftLabel && onDraft && (
        <button type="button" onClick={onDraft} disabled={submitting} className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          {draftLabel}
        </button>
      )}
      <button type="submit" disabled={submitting} className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
        {submitting ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 text-right font-medium">{value}</dd>
    </div>
  );
}

function CheckIcon({ type }: { type: CheckType }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true, className: "flex-none" } as const;
  if (type === "ok")
    return (
      <svg {...common} stroke="#067647" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12l5 5L20 7" />
      </svg>
    );
  if (type === "warn")
    return (
      <svg {...common} stroke="#B54708" strokeWidth="2.5" strokeLinecap="round">
        <path d="M12 8v5M12 17h.01" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    );
  return (
    <svg {...common} stroke="#B42318" strokeWidth="2.5" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}