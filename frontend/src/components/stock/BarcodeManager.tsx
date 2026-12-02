"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { internalEan13, printBarcodeLabels, validateBarcode } from "@/lib/stock/barcode";
import {
  createBarcode,
  deleteBarcode,
  setBarcodeActive,
  setPrimaryBarcode,
  type ActionResult,
} from "@/lib/stock/actions";
import { businessPrefix, formatMoney, nextInternalBarcode } from "@/lib/stock";
import type { Business, Shop } from "@/types";
import type { BarcodeFormat, Product, ProductBarcode } from "@/types/index";
import { BarcodeSvg } from "./BarcodeSvg";
import { Pill } from "./StockBadge";
import { EmptyRow, HeadRow, PrintIcon, Th } from "./table-parts";
import { Barcode, ScanLine } from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { StockNav } from "./StockNav";

import { useApp } from "@/components/providers/AppProvider";
const inputCls =
  "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function BarcodeManager({
  products,
  barcodes,
  businesses,
  shops,
}: {
  products: Product[];
  barcodes: ProductBarcode[];
  businesses: Business[];
  shops: Shop[];
}) {
  const router = useRouter();
  const lookup = useMemo(() => {
    const businessNames = new Map(businesses.map((business) => [business.id, business.name]));
    const shopNames = new Map(shops.map((shop) => [shop.id, shop.name]));
    return {
      businessName: (id: string) => businessNames.get(id) ?? "RC",
      shopName: (id: string) => shopNames.get(id) ?? id,
    };
  }, [businesses, shops]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const sortedProducts = useMemo(() => [...products].sort((a, b) => a.name.localeCompare(b.name)), [products]);
  const taken = useMemo(
    () => new Set([...barcodes.map((b) => b.value), ...products.map((p) => p.barcode ?? "")]),
    [barcodes, products],
  );

  /* ---------- Generate internal barcode ---------- */
  const [genProductId, setGenProductId] = useState(sortedProducts[0]?.id ?? "");
  const [genFormat, setGenFormat] = useState<"Code 128" | "EAN-13">("Code 128");
  const [genPrimary, setGenPrimary] = useState(true);
  const genProduct = byId.get(genProductId);
  /** Which side drawer is open: generate a new barcode, register a maker's barcode, or none. */
  const [drawer, setDrawer] = useState<"generate" | "register" | null>(null);
  const generated = useMemo(() => {
    if (!genProduct) return "";
    if (genFormat === "EAN-13") {
      const used = [...taken].filter((v) => /^2\d{12}$/.test(v)).map((v) => parseInt(v.slice(3, 12), 10));
      return internalEan13((used.length ? Math.max(...used) : 0) + 1);
    }
    const shop = shops.find((s) => s.id === genProduct.shopId);
    return nextInternalBarcode(businessPrefix(shop ? lookup.businessName(shop.businessId) : "RC"), [...taken]);
  }, [genProduct, genFormat, taken, shops, lookup]);

  /* ---------- Register existing barcode ---------- */
  const [search, setSearch] = useState("");
  const [regProductId, setRegProductId] = useState("");
  const [regValue, setRegValue] = useState("");
  const [regFormat, setRegFormat] = useState<BarcodeFormat>("EAN-13");
  const [regPrimary, setRegPrimary] = useState(false);
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedProducts.filter(
      (p) => !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.id.toLowerCase().includes(q),
    );
  }, [search, sortedProducts]);
  const regProduct = byId.get(regProductId) ?? matches[0];
  const regError = regValue.trim() ? validateBarcode(regValue, regFormat) : null;
  const regTaken = regValue.trim() !== "" && taken.has(regValue.trim());

  /* ---------- List ---------- */
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const run = (action: () => Promise<ActionResult>, success: string, after?: () => void) => {
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return setMessage({ tone: "err", text: result.error });
      setMessage({ tone: "ok", text: success });
      after?.();
      router.refresh();
    });
  };

  const label = (p: Product | undefined, value: string, format: BarcodeFormat) => ({
    name: p?.name ?? "Unknown product",
    value,
    format,
    price: p ? `LKR ${formatMoney(p.sellingPrice)}` : undefined,
  });

  const print = (items: ReturnType<typeof label>[]) => {
    if (!printBarcodeLabels(items)) setMessage({ tone: "err", text: "Allow pop-ups for this site to print labels." });
  };

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allSelected = barcodes.length > 0 && selected.size === barcodes.length;

  /* Pieces shared by the table and the card view */
  const selectAll = (
    <input
      type="checkbox"
      aria-label="Select all"
      checked={allSelected}
      onChange={() => setSelected(allSelected ? new Set() : new Set(barcodes.map((b) => b.id)))}
    />
  );
  const selectOne = (b: ProductBarcode) => (
    <input type="checkbox" aria-label={`Select ${b.value}`} checked={selected.has(b.id)} onChange={() => toggle(b.id)} />
  );
  const productCell = (productId: string) => {
    const p = byId.get(productId);
    return p ? (
      <Link href={`/stock/products/${p.id}`} className="text-gray-900 no-underline hover:underline">
        <span className="block">{p.name}</span>
        <span className="block text-xs text-muted">
          {p.id} · {lookup.shopName(p.shopId)}
        </span>
      </Link>
    ) : (
      <span className="text-muted">{productId}</span>
    );
  };
  const statusPills = (b: ProductBarcode) => (
    <>
      {b.primary ? <Pill tone="green">Primary</Pill> : <Pill>Secondary</Pill>}
      {b.active ? <Pill tone="green">Active</Pill> : <Pill>Inactive</Pill>}
    </>
  );
  const allowed = useApp().access("stock.barcodes");
  const rowActions = (b: ProductBarcode) => (
    <>
      <button
        type="button"
        aria-label={`Print ${b.value}`}
        title="Print label"
        onClick={() => print([label(byId.get(b.productId), b.value, b.format)])}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-gray-700 hover:bg-gray-50"
      >
        <PrintIcon />
      </button>
      {allowed.edit && !b.primary && b.active && (
        <SmallButton disabled={pending} onClick={() => run(() => setPrimaryBarcode(b.id), `${b.value} is now the primary barcode.`)}>
          Make primary
        </SmallButton>
      )}
      {allowed.edit && (
        <SmallButton
          disabled={pending}
          onClick={() => run(() => setBarcodeActive(b.id, !b.active), `${b.value} ${b.active ? "deactivated" : "activated"}.`)}
        >
          {b.active ? "Deactivate" : "Activate"}
        </SmallButton>
      )}
      {allowed.delete && (
        <SmallButton
          danger
          disabled={pending}
          onClick={() => {
            if (window.confirm(`Delete barcode ${b.value}?`)) run(() => deleteBarcode(b.id), `${b.value} deleted.`);
          }}
        >
          Delete
        </SmallButton>
      )}
    </>
  );

  return (
    <>
      {message && (
        <p
          role={message.tone === "err" ? "alert" : "status"}
          className={cn(
            "m-0 rounded-lg border px-3.5 py-2.5 text-sm",
            message.tone === "err" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-800",
          )}
        >
          {message.text}
        </p>
      )}

            <StockNav
        actions={
          allowed.add && (
          <>
            <Button
              variant="secondary"
              icon={<ScanLine className="size-4" aria-hidden="true" />}
              onClick={() => setDrawer("register")}
            >
              Register existing barcode
            </Button>
            <Button icon={<Barcode className="size-4" aria-hidden="true" />} onClick={() => setDrawer("generate")}>
              Generate barcode
            </Button>
          </>
          )
        }
      />

      <Drawer
        open={drawer === "generate"}
        onClose={() => setDrawer(null)}
        title="Generate internal barcode"
        description="For products without a maker's barcode"
        footer={
          <>
            <Button
              variant="secondary"
              disabled={!generated}
              onClick={() => print([label(genProduct, generated, genFormat)])}
            >
              Print label
            </Button>
            <Button
              disabled={!genProduct || !generated || pending}
              onClick={() =>
                run(
                  () =>
                    createBarcode({
                      productId: genProductId,
                      value: generated,
                      format: genFormat,
                      source: "Generated",
                      makePrimary: genPrimary,
                    }),
                  `Saved ${generated} for ${genProduct?.name}.`,
                  () => setDrawer(null),
                )
              }
            >
              Save barcode
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Field label="Product">
            <select value={genProductId} onChange={(e) => setGenProductId(e.target.value)} className={inputCls}>
              {sortedProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Barcode format">
            <select
              value={genFormat}
              onChange={(e) => setGenFormat(e.target.value as "Code 128" | "EAN-13")}
              className={inputCls}
            >
              <option>Code 128</option>
              <option value="EAN-13">EAN-13 (in-store 200…)</option>
            </select>
          </Field>
        </div>

        <div className="mt-4 flex flex-col items-center gap-1 rounded-lg border border-line bg-white p-4 text-center">
          <p className="m-0 text-sm font-semibold">{genProduct?.name ?? "Choose a product"}</p>
          {generated && <BarcodeSvg value={generated} format={genFormat} />}
          {genProduct && <p className="m-0 text-sm font-bold">LKR {formatMoney(genProduct.sellingPrice)}</p>}
        </div>

        <label className="mt-3 flex items-center gap-2 text-[13px] text-gray-700">
          <input type="checkbox" checked={genPrimary} onChange={(e) => setGenPrimary(e.target.checked)} />
          Make this the product&apos;s primary barcode
        </label>
      </Drawer>

      <Drawer
        open={drawer === "register"}
        onClose={() => setDrawer(null)}
        title="Register existing barcode"
        description="Scan the maker's barcode on the pack"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawer(null)}>
              Cancel
            </Button>
            <Button
              disabled={!regProduct || !regValue.trim() || !!regError || regTaken || pending}
              onClick={() =>
                run(
                  () =>
                    createBarcode({
                      productId: regProduct!.id,
                      value: regValue,
                      format: regFormat,
                      source: "Existing",
                      makePrimary: regPrimary,
                    }),
                  `Registered ${regValue.trim()} for ${regProduct?.name}.`,
                  () => {
                    setRegValue("");
                    setDrawer(null);
                  },
                )
              }
            >
              Save
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Field label="Search product">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or code"
              className={inputCls}
            />
          </Field>
          <Field label="Product">
            <select
              value={regProduct?.id ?? ""}
              onChange={(e) => setRegProductId(e.target.value)}
              className={inputCls}
              disabled={!matches.length}
            >
              {matches.length === 0 && <option value="">No matching products</option>}
              {matches.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <Field label="Barcode" hint="Scan with a reader or type it">
              <input
                value={regValue}
                onChange={(e) => setRegValue(e.target.value)}
                placeholder="e.g. 4792081010011"
                className={cn(inputCls, "font-mono")}
              />
            </Field>
            <Field label="Barcode type">
              <select
                value={regFormat}
                onChange={(e) => setRegFormat(e.target.value as BarcodeFormat)}
                className={inputCls}
              >
                <option>EAN-13</option>
                <option>UPC-A</option>
                <option>Code 128</option>
              </select>
            </Field>
          </div>

          <div className="rounded-lg bg-gray-50 px-3.5 py-3 text-[13px]">
            <p className="m-0 mb-1.5 font-semibold">Validation</p>
            {!regValue.trim() ? (
              <p className="m-0 text-muted">Enter or scan a barcode to check it.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                <li className={regError ? "text-red-700" : "text-green-700"}>
                  {regError ?? `Valid ${regFormat} barcode`}
                </li>
                <li className={regTaken ? "text-red-700" : "text-green-700"}>
                  {regTaken ? "Another product already uses this barcode" : "No other product uses this barcode"}
                </li>
              </ul>
            )}
          </div>

          <label className="flex items-center gap-2 text-[13px] text-gray-700">
            <input type="checkbox" checked={regPrimary} onChange={(e) => setRegPrimary(e.target.checked)} />
            Make this the product&apos;s primary barcode
          </label>
        </div>
      </Drawer>
        

      {/* List */}
      <Card>
        <CardHeader
          title="Barcode list"
          action={
            <Button
              variant="secondary"
              size="sm"
              disabled={selected.size === 0}
              onClick={() =>
                print(barcodes.filter((b) => selected.has(b.id)).map((b) => label(byId.get(b.productId), b.value, b.format)))
              }
            >
              Print selected{selected.size ? ` (${selected.size})` : ""}
            </Button>
          }
        />
        {/* Wide screens: compact table, related details stacked in one cell */}
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full border-collapse text-sm">
            <thead>
              <HeadRow>
                <Th>{selectAll}</Th>
                <Th>Barcode</Th>
                <Th>Product</Th>
                <Th>Type / source</Th>
                <Th>Status</Th>
                <Th right>Actions</Th>
              </HeadRow>
            </thead>
            <tbody>
              {barcodes.length === 0 ? (
                <EmptyRow colSpan={6}>No barcodes registered yet.</EmptyRow>
              ) : (
                barcodes.map((b) => {
                  return (
                    <tr key={b.id} className={cn("border-t border-gray-100 align-top", !b.active && "opacity-60")}>
                      <td className="px-3.5 py-3.5">{selectOne(b)}</td>
                      <td className="p-3.5">
                        <p className="m-0 font-mono text-xs [overflow-wrap:anywhere]">{b.value}</p>
                        <p className="m-0 text-xs font-semibold text-muted">{b.id}</p>
                      </td>
                      <td className="p-3.5">{productCell(b.productId)}</td>
                      <td className="p-3.5">
                        <p className="m-0 mb-1">{b.format}</p>
                        <Pill tone={b.source === "Generated" ? "blue" : "gray"}>{b.source}</Pill>
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-col items-start gap-1">{statusPills(b)}</div>
                      </td>
                      <td className="px-3.5 py-2">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">{rowActions(b)}</div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Narrower screens: one card per barcode */}
        <div className="flex flex-col lg:hidden">
          {barcodes.length > 0 && (
            <label className="-mx-5 flex items-center gap-2.5 border-y border-gray-100 bg-gray-50 px-5 py-2.5 text-xs font-medium uppercase tracking-wide text-muted">
              {selectAll}
              Select all
            </label>
          )}
          <ul className="-mx-5 my-0 flex list-none flex-col p-0">
            {barcodes.length === 0 ? (
              <li className="p-10 text-center text-sm text-muted">No barcodes registered yet.</li>
            ) : (
              barcodes.map((b) => (
                <li
                  key={b.id}
                  className={cn("flex flex-col gap-3 border-t border-gray-100 px-5 py-4 text-sm first:border-t-0", !b.active && "opacity-60")}
                >
                  <div className="flex items-start gap-3">
                    <div className="pt-0.5">{selectOne(b)}</div>
                    <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <p className="m-0 font-mono text-[13px] font-semibold">{b.value}</p>
                      <p className="m-0 text-xs text-muted">
                        {b.id} · {b.format}
                      </p>
                    </div>
                  </div>
                  <div className="[overflow-wrap:anywhere]">{productCell(b.productId)}</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Pill tone={b.source === "Generated" ? "blue" : "gray"}>{b.source}</Pill>
                    {statusPills(b)}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">{rowActions(b)}</div>
                </li>
              ))
            )}
          </ul>
        </div>
      </Card>
    </>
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

function SmallButton({ danger, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "h-9 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium hover:bg-gray-50 disabled:opacity-50",
        danger ? "text-red-700" : "text-gray-700",
      )}
    />
  );
}