"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { CATEGORIES, formatDateTime, formatMoney, nextId, todayLocal } from "@/lib/stock";
import {
  DISCOUNT_TYPES,
  MAX_DOCUMENT_BYTES,
  appliesToLabel,
  checkPromotion,
  dateRangeLabel,
  discountHeadline,
  productScopeLabel,
  productsInPromotion,
  promotionToInput,
} from "@/lib/promotions";
import { createPromotion, updatePromotion } from "@/lib/promotions/actions";
import type { Business, CurrentUser, Shop } from "@/types";
import type { DiscountType, Promotion, PromotionInput, PromotionSavedStatus, Product } from "@/types/index";
import { useApp } from "@/components/providers/AppProvider";

interface FormState {
  code: string;
  name: string;
  description: string;
  type: DiscountType;
  value: string;
  minSpend: string;
  usageLimit: string;
  productIds: string[];
  categories: string[];
  allShops: boolean;
  shopIds: string[];
  startDate: string;
  endDate: string;
  status: PromotionSavedStatus;
  notes: string;
}

const inputCls =
  "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const numberCls = `${inputCls} text-right tabular-nums`;

const optionalNumber = (v: string) => (v.trim() === "" ? null : Number(v));

export function PromotionForm({
  businesses,
  shops,
  products,
  promotions,
  currentUser,
  promotion,
}: {
  businesses: Business[];
  shops: Shop[];
  /** Products from Stock, for the product picker and the "applies to" count */
  products: Product[];
  /** All promotions, for the unique-code check and the next ID */
  promotions: Promotion[];
  currentUser: CurrentUser;
  /** Pass a promotion to edit it; leave out to create a new one. */
  promotion?: Promotion;
}) {
  const isEdit = !!promotion;
  const codeLocked = !!promotion && promotion.stats.uses > 0;
  const router = useRouter();
  const lookup = useMemo(
    () => ({
      shopLabel: (shopId: string) => shops.find((shop) => shop.id === shopId)?.name ?? shopId,
      businessName: (businessId: string) => businesses.find((business) => business.id === businessId)?.name ?? businessId,
    }),
    [businesses, shops],
  );
  const [today] = useState(todayLocal);

  const [form, setForm] = useState<FormState>(() => {
    if (promotion) {
      const p = promotionToInput(promotion);
      return {
        ...p,
        value: String(p.value),
        minSpend: p.minSpend === null ? "" : String(p.minSpend),
        usageLimit: p.usageLimit === null ? "" : String(p.usageLimit),
      };
    }
    return {
      code: "",
      name: "",
      description: "",
      type: "Percentage",
      value: "",
      minSpend: "",
      usageLimit: "",
      productIds: [],
      categories: [],
      allShops: true,
      shopIds: [],
      startDate: today,
      endDate: today,
      status: "Active",
      notes: "",
    };
  });
  const [documents, setDocuments] = useState<File[]>([]);
  // Promotions › Promotion documents (Users & Roles): see the saved ones / upload more
  const docs = useApp().access("promotions.documents");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState<false | "draft" | "save">(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const text =
    (key: "code" | "name" | "description" | "value" | "minSpend" | "usageLimit" | "startDate" | "endDate" | "notes") =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(key, e.target.value);
  const toggleIn = (key: "categories" | "shopIds" | "productIds", item: string) =>
    setForm((f) => ({ ...f, [key]: f[key].includes(item) ? f[key].filter((x) => x !== item) : [...f[key], item] }));

  const toInput = (status: PromotionSavedStatus): PromotionInput => ({
    code: form.code,
    name: form.name,
    description: form.description,
    type: form.type,
    value: Number(form.value) || 0,
    minSpend: optionalNumber(form.minSpend),
    usageLimit: optionalNumber(form.usageLimit),
    productIds: form.productIds,
    categories: form.type === "Special Price" ? [] : form.categories,
    allShops: form.allShops,
    shopIds: form.allShops ? [] : form.shopIds,
    startDate: form.startDate,
    endDate: form.endDate,
    status,
    notes: form.notes,
    documents,
  });

  const input = toInput(form.status);
  const checks = useMemo(
    () => checkPromotion(input, { promotions, products, editing: promotion, today }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form, promotions, products, promotion, today],
  );
  const covered = productsInPromotion(input, products);
  const categories = useMemo(
    () => Array.from(new Set([...CATEGORIES, ...products.map((p) => p.category)])).sort(),
    [products],
  );
  const chosenProducts = form.productIds.map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[];
  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => p.active && !form.productIds.includes(p.id))
      .filter((p) => form.allShops || form.shopIds.includes(p.shopId))
      .filter((p) => [p.name, p.code, p.barcode ?? ""].some((v) => v.toLowerCase().includes(q)))
      .slice(0, 6);
  }, [search, products, form.productIds, form.allShops, form.shopIds]);

  const handleDocuments = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const tooBig = files.find((f) => f.size > MAX_DOCUMENT_BYTES);
    if (tooBig) {
      setError(`${tooBig.name} is larger than 10 MB.`);
      e.target.value = "";
      return;
    }
    setError(null);
    setDocuments((d) => [...d, ...files]);
    e.target.value = "";
  };

  const save = async (asDraft: boolean) => {
    const status: PromotionSavedStatus = asDraft ? "Draft" : form.status;
    const payload = toInput(status);
    const problem = checkPromotion(payload, { promotions, products, editing: promotion, today }).find(
      (c) => c.type === "err",
    );
    if (problem) {
      setError(`${problem.text}.`);
      return;
    }
    setError(null);
    setSaving(asDraft ? "draft" : "save");
    try {
      const result = promotion ? await updatePromotion(promotion.id, payload) : await createPromotion(payload);
      if (!result.ok) {
        setSaving(false);
        setError(result.error);
        return;
      }
      router.push(`/promotions/${result.id}`);
      router.refresh();
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error ? err.message : "Couldn't save the promotion. Try again.");
    }
  };

  const valueHint =
    form.type === "Percentage"
      ? "Percent off, e.g. 10"
      : form.type === "Fixed Amount"
        ? "LKR off the bill or item"
        : "The new selling price in LKR";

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
        <FormSection title="Promotion details">
          <Field label="Promotion ID">
            <input
              readOnly
              value={promotion ? promotion.id : `${nextId("PRM", promotions.map((p) => p.id), 4)} (auto)`}
              className="h-11 rounded-lg border border-line bg-gray-50 px-3 text-sm text-muted"
            />
          </Field>
          <Field
            label="Promotion code *"
            hint={codeLocked ? "Already used at the till, so it can't change" : "Cashiers enter this at the till"}
          >
            <input
              value={form.code}
              onChange={(e) => set("code", e.target.value.toUpperCase())}
              readOnly={codeLocked}
              placeholder="e.g. BEV10"
              className={cn(inputCls, "font-mono uppercase", codeLocked && "bg-gray-50 text-muted")}
            />
          </Field>
          <Field label="Promotion name *">
            <input value={form.name} onChange={text("name")} placeholder="e.g. Weekend Beverages 10%" className={inputCls} />
          </Field>
          <div className="col-span-full">
            <Field label="Description">
              <textarea
                rows={3}
                value={form.description}
                onChange={text("description")}
                placeholder="What the offer is, shown on receipts and reports"
                className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </Field>
          </div>
        </FormSection>

        <FormSection title="Discount">
          <Field label="Promotion type *">
            <select value={form.type} onChange={(e) => set("type", e.target.value as DiscountType)} className={inputCls}>
              {DISCOUNT_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label={form.type === "Special Price" ? "Special price (LKR) *" : "Discount value *"} hint={valueHint}>
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.value} onChange={text("value")} className={numberCls} />
          </Field>
          <Field label="Minimum purchase amount (LKR)" hint="Leave blank for no minimum">
            <input type="number" min={0} step="0.01" inputMode="decimal" value={form.minSpend} onChange={text("minSpend")} className={numberCls} />
          </Field>
          <Field
            label="Usage limit"
            hint={promotion && promotion.stats.uses > 0 ? `Used ${promotion.stats.uses} times so far` : "Leave blank for unlimited"}
          >
            <input type="number" min={1} step={1} value={form.usageLimit} onChange={text("usageLimit")} placeholder="Unlimited" className={numberCls} />
          </Field>
        </FormSection>

        <FormSection title="Applies to" columns={1}>
          <div className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
            <label htmlFor="product-search">Applicable products{form.type === "Special Price" ? " *" : ""}</label>
            <input
              id="product-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search and add products by name, code or barcode"
              className={inputCls}
              autoComplete="off"
            />
            {results.length > 0 && (
              <ul className="m-0 list-none overflow-hidden rounded-lg border border-line bg-white p-0 shadow-sm">
                {results.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        toggleIn("productIds", p.id);
                        setSearch("");
                      }}
                      className="flex w-full items-center justify-between gap-3 border-0 bg-white px-3.5 py-2.5 text-left text-sm hover:bg-gray-50"
                    >
                      <span>
                        <span className="block font-medium text-gray-900">{p.name}</span>
                        <span className="block text-xs font-normal text-muted">
                          {p.code} · {lookup.shopLabel(p.shopId)}
                        </span>
                      </span>
                      <span className="whitespace-nowrap text-xs font-normal text-muted">LKR {formatMoney(p.sellingPrice)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {search.trim() && results.length === 0 && (
              <span className="text-xs font-normal text-muted">No matching products in the chosen shops.</span>
            )}
            {chosenProducts.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {chosenProducts.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center gap-1.5 rounded-full bg-brand-soft py-1 pl-3 pr-1 text-[13px] font-medium text-brand-hover"
                  >
                    {p.name}
                    <button
                      type="button"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => toggleIn("productIds", p.id)}
                      className="flex h-6 w-6 items-center justify-center rounded-full border-0 bg-transparent text-brand-hover hover:bg-brand-muted"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <CheckGroup
            legend="Applicable categories"
            hint={
              form.type === "Special Price"
                ? "A special price applies to the chosen products only"
                : "Leave all unticked (and no products) to cover every product"
            }
          >
            {categories.map((c) => (
              <Check
                key={c}
                label={c}
                checked={form.type !== "Special Price" && form.categories.includes(c)}
                disabled={form.type === "Special Price"}
                onChange={() => toggleIn("categories", c)}
              />
            ))}
          </CheckGroup>

          <CheckGroup legend="Applicable businesses / shops">
            <Check label="All shops" checked={form.allShops} onChange={() => set("allShops", !form.allShops)} />
            {shops.map((s) => (
              <Check
                key={s.id}
                label={lookup.shopLabel(s.id)}
                checked={form.allShops || form.shopIds.includes(s.id)}
                disabled={form.allShops}
                onChange={() => toggleIn("shopIds", s.id)}
              />
            ))}
          </CheckGroup>
        </FormSection>

        <FormSection title="Schedule & status">
          <Field label="Start date *">
            <input type="date" value={form.startDate} onChange={text("startDate")} className={inputCls} />
          </Field>
          <Field label="End date *">
            <input type="date" min={form.startDate} value={form.endDate} onChange={text("endDate")} className={inputCls} />
          </Field>
          <Field label="Promotion status" hint="Active promotions run automatically between the dates">
            <select value={form.status} onChange={(e) => set("status", e.target.value as PromotionSavedStatus)} className={inputCls}>
              <option>Draft</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </Field>
        </FormSection>

        <FormSection title="Documents & notes" columns={1}>
          {docs.add && (
          <Field label="Attached documents">
            <span className="relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed border-gray-300 bg-gray-50 p-6 text-center hover:bg-gray-100">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
              </svg>
              <span className="text-sm font-semibold text-brand">Click to upload</span>
              <span className="text-xs text-muted">Poster artwork, supplier agreement · up to 10 MB each</span>
              <input type="file" multiple onChange={handleDocuments} className="absolute inset-0 cursor-pointer opacity-0" />
            </span>
          </Field>
          )}
          {(documents.length > 0 || (docs.view && (promotion?.documentNames.length ?? 0) > 0)) && (
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px]">
              {docs.view && promotion?.documentNames.map((n) => (
                <li key={n} className="text-muted">
                  📎 {n} <span className="text-xs">(saved)</span>
                </li>
              ))}
              {documents.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-2">
                  📎 {f.name}
                  <button
                    type="button"
                    onClick={() => setDocuments((d) => d.filter((_, j) => j !== i))}
                    className="border-0 bg-transparent text-xs font-medium text-red-700"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Field label="Notes">
            <textarea
              rows={3}
              value={form.notes}
              onChange={text("notes")}
              className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </Field>
        </FormSection>

        {error && (
          <p role="alert" className="m-0 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </p>
        )}

        <FormActions
          cancelHref={promotion ? `/promotions/${promotion.id}` : "/promotions"}
          submitLabel={isEdit ? "Save changes" : "Save promotion"}
          draftLabel="Save as draft"
          onDraft={() => {
            if (!saving) save(true);
          }}
          submitting={saving !== false}
        />
      </form>

      <aside aria-label="Preview and checks" className="flex flex-[1_1_300px] flex-col gap-4">
        <Card>
          <h2 className="m-0 mb-3 text-[15px] font-semibold">Preview</h2>
          <div className="flex flex-col gap-1.5 rounded-xl bg-gradient-to-br from-brand-hover to-brand p-4 text-white">
            <span className="w-fit rounded-md bg-white/20 px-2 py-0.5 font-mono text-xs">Code {form.code || "—"}</span>
            <span className="text-2xl font-bold">
              {Number(form.value) > 0 ? discountHeadline(form.type, Number(form.value)) : "Set a discount"}
            </span>
            <span className="text-[13px] text-white/90">
              {productScopeLabel(input)}
              {input.minSpend ? ` · min. spend LKR ${formatMoney(input.minSpend).replace(/\.00$/, "")}` : ""}
            </span>
            <span className="text-[13px] text-white/90">
              {dateRangeLabel(form.startDate, form.endDate)} · {appliesToLabel(input, shops, lookup)}
            </span>
          </div>
          <p className="mb-0 mt-2.5 text-[13px] text-muted">
            Covers <strong className="text-gray-900">{covered.length}</strong> active product
            {covered.length === 1 ? "" : "s"}
            {input.usageLimit ? ` · limited to ${input.usageLimit} uses` : ""}
          </p>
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

        <Card>
          <h2 className="m-0 mb-3 text-[15px] font-semibold">Record info</h2>
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Row label="Created by" value={promotion ? promotion.createdBy : `${currentUser.fullName} (${currentUser.role})`} />
            <Row label="Created date" value={promotion ? formatDateTime(promotion.createdAt) : "On save"} />
          </dl>
        </Card>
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
  columns?: 1 | 2;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="m-0 mb-4 text-[15px] font-semibold text-gray-900">{title}</h2>
      <div className={cn("grid gap-4", columns === 1 ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2")}>
        {children}
      </div>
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
  draftLabel: string;
  onDraft: () => void;
  submitting: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <a href={cancelHref} className="text-sm font-medium text-gray-700 hover:text-gray-900">
        Cancel
      </a>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onDraft}
          disabled={submitting}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {draftLabel}
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Saving…" : submitLabel}
        </button>
      </div>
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

function CheckGroup({ legend, hint, children }: { legend: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 p-0 text-[13px] font-medium text-gray-700">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      {hint && <p className="mb-0 mt-1.5 text-xs text-muted">{hint}</p>}
    </fieldset>
  );
}

function Check({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[13px]",
        checked ? "border-brand bg-brand-soft font-medium text-gray-900" : "border-gray-300 bg-white text-gray-700",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <input type="checkbox" checked={checked} disabled={disabled} onChange={onChange} />
      {label}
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

function CheckIcon({ type }: { type: "ok" | "warn" | "err" }) {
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