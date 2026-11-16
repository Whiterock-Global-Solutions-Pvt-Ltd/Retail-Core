import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StockNav } from "@/components/stock/StockNav";
import { BarcodeSvg } from "@/components/stock/BarcodeSvg";
import { DeleteProductButton } from "@/components/stock/DeleteProductButton";
import { Pill, StockStatusBadge } from "@/components/stock/StockBadge";
import { getBarcodes, getMovements, getProduct } from "@/lib/stock-data";
import { guessFormat } from "@/lib/barcode";
import { formatChange, formatDateTime, formatMoney, formatQty, marginPct, stockStatus } from "@/lib/stock";
import { mockBusinesses, mockShops } from "@/lib/mock-data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  return { title: product?.name ?? "Product" };
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <ProductPageContent params={params} />
    </Suspense>
  );
}

async function ProductPageContent({ params }: Props) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  const [movements, barcodes] = await Promise.all([getMovements(id), getBarcodes(id)]);

  // Replace with fetches to /api/businesses/ and /api/shops/
  const businessName = mockBusinesses.find((business) => business.id === product.businessId)?.name ?? product.businessId;
  const shop = mockShops.find((item) => item.id === product.shopId);
  const shopName = shop?.name ?? product.shopId;
  const status = stockStatus(product);
  const primary = barcodes.find((b) => b.primary && b.active);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link href="/stock/products" className="text-[13px] font-medium text-brand no-underline hover:underline">
            ← Back to products
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="m-0 text-[28px] font-bold">{product.name}</h1>
            {product.active ? <StockStatusBadge status={status} /> : <Pill>Inactive</Pill>}
          </div>
          <p className="m-0 text-sm text-muted">
            {product.id} · {product.code} · {shopName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button href={`/stock/adjustments?product=${product.id}`} variant="secondary">
            Adjust stock
          </Button>
          <Button href={`/stock/products/${product.id}/edit`}>Edit</Button>
          <DeleteProductButton id={product.id} name={product.name} quantity={product.quantity} variant="button" redirectTo="/stock/products" />
        </div>
      </header>
      <StockNav />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Stock" />
          <p className="m-0 text-4xl font-bold tabular-nums">{formatQty(product.quantity)}</p>
          <p className="mb-4 mt-1 text-sm text-muted">{product.unit.toLowerCase()}s available</p>
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Detail label="Reorder level" value={formatQty(product.reorderLevel)} />
            <Detail label="Stock value (cost)" value={`LKR ${formatMoney(product.quantity * product.purchasePrice)}`} />
            <Detail label="Stock value (selling)" value={`LKR ${formatMoney(product.quantity * product.sellingPrice)}`} />
          </dl>
        </Card>

        <Card>
          <CardHeader title="Pricing" />
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Detail label="Purchase price" value={`LKR ${formatMoney(product.purchasePrice)}`} />
            <Detail label="Selling price" value={`LKR ${formatMoney(product.sellingPrice)}`} />
            <Detail label="Profit per unit" value={`LKR ${formatMoney(product.sellingPrice - product.purchasePrice)}`} />
            <Detail label="Margin (on cost)" value={`${marginPct(product.purchasePrice, product.sellingPrice).toFixed(1)}%`} />
          </dl>
        </Card>

        <Card>
          <CardHeader title="Details" />
          <dl className="m-0 flex flex-col gap-2.5 text-[13px]">
            <Detail label="Category" value={product.category} />
            <Detail label="Unit" value={product.unit} />
            <Detail label="Business" value={businessName} />
            <Detail label="Shop" value={shopName} />
            <Detail label="Created" value={`${formatDateTime(product.createdAt)} by ${product.createdBy}`} />
          </dl>
          {product.description && <p className="mb-0 mt-3 text-[13px] text-gray-700">{product.description}</p>}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <Card>
          <CardHeader
            title="Barcodes"
            action={
              <Button href="/stock/barcodes" variant="ghost" size="sm">
                Manage
              </Button>
            }
          />
          {primary ? (
            <div className="flex justify-center rounded-lg border border-line bg-white p-3">
              <BarcodeSvg value={primary.value} format={primary.format} />
            </div>
          ) : product.barcode ? (
            <div className="flex justify-center rounded-lg border border-line bg-white p-3">
              <BarcodeSvg value={product.barcode} format={guessFormat(product.barcode)} />
            </div>
          ) : (
            <p className="m-0 text-sm text-muted">No barcode yet. Generate one from the Barcodes screen.</p>
          )}
          {barcodes.length > 0 && (
            <ul className="mb-0 mt-3 flex list-none flex-col gap-2 p-0 text-[13px]">
              {barcodes.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs">{b.value}</span>
                  <span className="flex gap-1.5">
                    {b.primary && <Pill tone="green">Primary</Pill>}
                    {!b.active && <Pill>Inactive</Pill>}
                    <Pill tone={b.source === "Generated" ? "blue" : "gray"}>{b.format}</Pill>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Recent stock movements"
            action={
              <Button href="/stock/movements" variant="ghost" size="sm">
                View all
              </Button>
            }
          />
          {movements.length === 0 ? (
            <p className="m-0 text-sm text-muted">No stock movements yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-sm tabular-nums">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    <th className="py-2 font-semibold">Date &amp; time</th>
                    <th className="py-2 font-semibold">Type</th>
                    <th className="py-2 text-right font-semibold">Previous</th>
                    <th className="py-2 text-right font-semibold">Change</th>
                    <th className="py-2 text-right font-semibold">New</th>
                    <th className="py-2 pl-4 font-semibold">Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.slice(0, 10).map((m) => (
                    <tr key={m.id} className="border-t border-gray-100">
                      <td className="whitespace-nowrap py-2.5">{formatDateTime(m.at)}</td>
                      <td className="py-2.5">{m.type}</td>
                      <td className="py-2.5 text-right">{m.previous}</td>
                      <td className={`py-2.5 text-right font-semibold ${m.change > 0 ? "text-green-700" : "text-red-700"}`}>
                        {formatChange(m.change)}
                      </td>
                      <td className="py-2.5 text-right font-semibold">{m.newQuantity}</td>
                      <td className="py-2.5 pl-4 font-mono text-xs">{m.reference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 text-right font-medium">{value}</dd>
    </div>
  );
}