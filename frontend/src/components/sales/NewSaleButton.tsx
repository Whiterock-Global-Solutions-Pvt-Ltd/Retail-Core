"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, X } from "lucide-react";
import { Alert, Button } from "@/components";
import { NewSaleDrawer } from "@/components/sales/NewSaleDrawer";
import type { Product, ProductBarcode, SalePaymentMethod, Shop } from "@/types/index";

/** "New sale" button: opens the bill drawer, then shows what was saved and any stock warnings. */
export function NewSaleButton({
  products,
  barcodes,
  shops,
  paymentMethods,
  allowNegativeStock,
}: {
  products: Product[];
  barcodes: ProductBarcode[];
  shops: Shop[];
  paymentMethods: SalePaymentMethod[];
  allowNegativeStock: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<{ message: string; warnings: string[] } | null>(null);

  return (
    <>
      <Button
        icon={<ShoppingCart className="size-4" aria-hidden="true" />}
        onClick={() => {
          setDone(null);
          setOpen(true);
        }}
      >
        New sale
      </Button>

      {open && (
        <NewSaleDrawer
          products={products}
          barcodes={barcodes}
          shops={shops}
          paymentMethods={paymentMethods}
          allowNegativeStock={allowNegativeStock}
          onClose={() => setOpen(false)}
          onSaved={(message, warnings) => {
            setOpen(false);
            setDone({ message, warnings });
            router.refresh();
          }}
        />
      )}

      {done && (
        <div className="fixed bottom-4 right-4 z-40 flex w-[min(400px,calc(100%-32px))] flex-col gap-2 shadow-lg">
          <div className="relative">
            <Alert tone="success">
              <span className="block pr-6">{done.message}</span>
            </Alert>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setDone(null)}
              className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-md text-green-900 hover:bg-green-100"
            >
              <X className="size-4" />
            </button>
          </div>
          {done.warnings.length > 0 && (
            <Alert tone="warning">
              <p className="m-0 font-medium">Stock warning</p>
              <ul className="m-0 mt-1 list-disc pl-5">
                {done.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </Alert>
          )}
        </div>
      )}
    </>
  );
}
