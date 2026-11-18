import type { ReactNode } from "react";
import { Tabs } from "@/components";

/** Sub-navigation shown on the Expenses pages. The active tab follows the URL. */
export function ExpenseTabs({ actions }: { actions?: ReactNode }) {
  return (
    <Tabs
      items={[
        { label: "Expense list", href: "/expenses" },
        { label: "Add expense", href: "/expenses/new" },
        { label: "Expense categories", href: "/expenses/categories" },
        
      ]}
      actions={actions}
    />
  );
}
