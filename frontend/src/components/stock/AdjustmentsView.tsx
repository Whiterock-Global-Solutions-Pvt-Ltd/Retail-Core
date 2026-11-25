"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import type { Business, Shop } from "@/types";
import type { Product, StockAdjustment } from "@/types/index";
import { AdjustmentForm } from "./AdjustmentForm";
import { StockNav } from "./StockNav";

import { useApp } from "@/components/providers/AppProvider";
/**
 * Stock adjustments page body: the tabs with a "New adjustment" button, the list (passed as children),
 * and the form in a drawer on the right.
 */
export function AdjustmentsView({
  products,
  adjustments,
  businesses,
  shops,
  initialProductId,
  children,
}: {
  products: Product[];
  adjustments: StockAdjustment[];
  businesses: Business[];
  shops: Shop[];
  /** From /stock/adjustments?product=PRD-0002 (the "Adjust stock" link): opens the drawer with that product. */
  initialProductId?: string;
  /** The adjustments list. */
  children: ReactNode;
}) {
  const canAdd = useApp().access("stock.adjustments").add;
  // "?product=…" opens the form straight away, for users who may add adjustments
  const [open, setOpen] = useState(!!initialProductId && canAdd);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <>
      <StockNav
        actions={
          canAdd && (
          <Button
            icon={<Plus className="size-4" aria-hidden="true" />}
            onClick={() => {
              setMessage(null);
              setOpen(true);
            }}
          >
            New adjustment
          </Button>
          )
        }
      />

      {message && (
        <p role="status" className="m-0 rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-800">
          {message}
        </p>
      )}

      {children}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="New adjustment"
        description="Stock in, stock out, or a correction after a stock count"
      >
        <AdjustmentForm
          plain
          products={products}
          adjustments={adjustments}
          businesses={businesses}
          shops={shops}
          initialProductId={initialProductId}
          onCancel={() => setOpen(false)}
          onSaved={(m) => {
            setMessage(m);
            setOpen(false);
          }}
        />
      </Drawer>
    </>
  );
}