import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DeleteSalesButton } from "@/components/sales/DeleteSalesButton";
import { getSalesRecord } from "@/lib/sales-data";
import { formatDate, formatLKR, salesTotal } from "@/lib/mock-data";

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
  const record = await getSalesRecord(id);
  if (!record) notFound();

  const total = salesTotal(record);
  const net = total - record.refund;
  const pct = (n: number) => (total > 0 ? `${((n / total) * 100).toFixed(1)}%` : "–");
  const locked = record.status === "Approved";

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link href="/sales" className="text-[13px] font-medium text-brand no-underline hover:underline">
            ← Back to sales history
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="m-0 text-[28px] font-bold">{record.id}</h1>
            <StatusBadge status={record.status} />
          </div>
          <p className="m-0 text-sm text-muted">
            {record.biz} – {record.shop} · {formatDate(record.date)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {!locked && <Button href={`/sales/${record.id}/edit`}>Edit</Button>}
          <DeleteSalesButton id={record.id} status={record.status} redirectTo="/sales" />
        </div>
      </header>

      {locked && (
        <p className="m-0 rounded-lg border border-line bg-surface px-4 py-3 text-[13px] text-muted">
          This record is approved, so it can&apos;t be edited or deleted. Corrections are made as adjustments with a
          reason and kept in the history.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader title="Sales amounts" description="LKR, by payment method" />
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
            <Detail label="Business" value={record.biz} />
            <Detail label="Shop" value={record.shop} />
            <Detail label="Sales date" value={formatDate(record.date)} />
            <Detail label="Transactions" value={formatLKR(record.txns)} />
            <Detail
              label="Average sale"
              value={record.txns > 0 ? `LKR ${formatLKR(Math.round(total / record.txns))}` : "–"}
            />
            <Detail label="Entered by" value={record.by} />
            <Detail label="Status" value={record.status} />
          </dl>
        </Card>
      </div>

      <Card>
        <CardHeader title="Notes" />
        <p className="m-0 whitespace-pre-wrap text-sm text-gray-700">{record.notes || "No notes added."}</p>
      </Card>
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