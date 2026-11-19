import type { ReactNode } from "react";
import { Tabs } from "@/components";

/** Sub-navigation for the Suppliers pages. The active tab follows the URL. Optional buttons sit at the right end. */
export function SupplierTabs({ actions }: { actions?: ReactNode }) {
  return (
    <Tabs
      items={[
        { label: "Suppliers", href: "/suppliers" },
        { label: "Purchase orders", href: "/suppliers/purchases" },
        { label: "Payments", href: "/suppliers/payments" },
      ]}
      actions={actions}
    />
  );
}