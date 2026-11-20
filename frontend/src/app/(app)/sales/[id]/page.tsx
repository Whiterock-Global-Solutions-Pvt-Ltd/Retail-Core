import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DeleteSalesButton } from "@/components/sales/DeleteSalesButton";
import { SalesNotesPanel } from "@/components/sales/SalesNotesPanel";
import { getRoles, getUsers } from "@/lib/users/data";
import { getSalesRecord } from "@/lib/sales/data";
import { formatDate, formatLKR, mockUser, salesTotal } from "@/lib/mock/data";
import { todayLocal } from "@/lib/utils/dates";
import { canReviewSales, editBlocker, kindOf, linesTotal, reviewOf } from "@/lib/sales";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Sales record" };

type Props = { params: Promise<{ id: string }> };

export default function SalesRecordPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading sales record…</p>}>
      <SalesRecordView params={params} />
    </Suspense>
  );
}

async function SalesRecordView({ params }: Props) {
  const { id } = await params;
  const [record, users, roles] = await Promise.all([getSalesRecord(id), getUsers(), getRoles()]);
  if (!record) notFound();

  const roleName = new Map(roles.map((r) => [r.id, r.name]));
  const people = users
    .filter((u) => u.status === "Active")
    .map((u) => ({ id: u.id, name: u.fullName, role: roleName.get(u.roleId) ?? "" }));

  const total = salesTotal(record);
  const net = total - record.refund;
  const pct = (n: number) => (total > 0 ? `${((n / total) * 100).toFixed(1)}%` : "–");
  const blocker = editBlocker(mockUser, record, todayLocal());
  const review = reviewOf(record);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="m-0 text-[28px] font-bold">{record.id}</h1>
            <StatusBadge status={record.status} />
            {record.status === "Saved" && <StatusBadge status={review} />}
          </div>
          <p className="m-0 text-sm text-muted">
            {record.shop} · {formatDate(record.date)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {!blocker && <Button href={`/sales/${record.id}/edit`}>Edit</Button>}
          {!blocker && <DeleteSalesButton id={record.id} status={record.status} redirectTo="/sales" />}
        </div>
      </header>

      {record.status === "Void" ? (
        <p className="m-0 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
          This record was voided{record.voidReason ? `: ${record.voidReason}` : ""}. It no longer counts in totals and
          its items went back into stock.
        </p>
      ) : (
        blocker && (
          <p className="m-0 rounded-lg border border-line bg-surface px-4 py-3 text-[13px] text-muted">{blocker}</p>
        )
      )}

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader
            title="Sales amounts"
            description={record.method ? `LKR, by payment method · Paid by ${record.method}` : "LKR, by payment method"}
          />
          <table className="w-full border-collapse text-sm tabular-nums">
            <tbody>
              <AmountRow label="Cash" value={record.cash} share={pct(record.cash)} />
              <AmountRow label="Card" value={record.card} share={pct(record.card)} />
              <AmountRow label="Other payments" value={record.other} share={pct(record.other)} />
              <tr className="border-t border-line font-semibold">
                <td className="py-3">Total sales</td>
                <td className="py-3 text-right">LKR {formatLKR(total)}</td>
                <td className="w-20 py-3 text-right text-muted">100%</td>
              </tr>
              <tr className="border-t border-gray-100 text-muted">
                <td className="py-3">Refunds</td>
                <td className="py-3 text-right">− LKR {formatLKR(record.refund)}</td>
                <td className="w-20 py-3 text-right">{pct(record.refund)}</td>
              </tr>
              <tr className="border-t border-line text-base font-bold">
                <td className="py-3">Net sales</td>
                <td className="py-3 text-right">LKR {formatLKR(net)}</td>
                <td className="w-20" />
              </tr>
            </tbody>
          </table>
        </Card>

        <Card>
          <CardHeader title="Record details" />
          <dl className="m-0 flex flex-col gap-3 text-[13px]">
            <Detail label="Business / Shop" value={record.shop} />
            <Detail label="Sales date" value={formatDate(record.date)} />
            <Detail label="Transactions" value={formatLKR(record.txns)} />
            <Detail
              label="Average sale"
              value={record.txns > 0 ? `LKR ${formatLKR(Math.round(total / record.txns))}` : "–"}
            />
            <Detail label="Type" value={kindOf(record)} />
            <Detail label="Entered by" value={record.by} />
            <Detail label="Status" value={record.status} />
            {record.status === "Saved" && (
              <Detail
                label="Review"
                value={record.reviewedBy ? `${review} · ${record.reviewedBy}` : review}
              />
            )}
          </dl>
        </Card>
      </div>

      {record.lines && record.lines.length > 0 && (
        <Card>
          <CardHeader
            title="Items"
            description={`${record.lines.length} product${record.lines.length === 1 ? "" : "s"} · stock was deducted when saved`}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-sm tabular-nums">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="pb-2 font-semibold">Product</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Qty</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Unit price</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Line total</th>
                </tr>
              </thead>
              <tbody>
                {record.lines.map((l) => (
                  <tr key={l.productId} className="border-t border-gray-100">
                    <td className="py-2.5">
                      <Link href={`/stock/products/${l.productId}`} className="font-medium text-ink no-underline hover:underline">
                        {l.name}
                      </Link>
                    </td>
                    <td className="py-2.5 text-right">{formatLKR(l.quantity)}</td>
                    <td className="py-2.5 text-right">{formatCurrency(l.unitPrice)}</td>
                    <td className="py-2.5 text-right">{formatCurrency(l.quantity * l.unitPrice)}</td>
                  </tr>
                ))}
                <tr className="border-t border-line font-semibold">
                  <td className="py-2.5">Total</td>
                  <td className="py-2.5 text-right">{formatLKR(record.lines.reduce((n, l) => n + l.quantity, 0))}</td>
                  <td />
                  <td className="py-2.5 text-right">{formatCurrency(linesTotal(record.lines))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Notes" />
        <p className="m-0 whitespace-pre-wrap text-sm text-gray-700">{record.notes || "No notes added."}</p>
      </Card>

      <SalesNotesPanel record={record} people={people} canReview={canReviewSales(mockUser)} />
    </>
  );
}

function AmountRow({ label, value, share }: { label: string; value: number; share: string }) {
  return (
    <tr className="border-t border-gray-100 first:border-t-0">
      <td className="py-3">{label}</td>
      <td className="py-3 text-right">LKR {formatLKR(value)}</td>
      <td className="w-20 py-3 text-right text-muted">{share}</td>
    </tr>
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