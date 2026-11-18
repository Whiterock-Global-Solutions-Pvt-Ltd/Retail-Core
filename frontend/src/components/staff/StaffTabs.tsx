import type {ReactNode} from "react";
import { Tabs } from "@/components";

/** Sub-navigation for the Staff pages. The active tab follows the URL. */
export function StaffTabs({ actions }: { actions?: ReactNode }) {
  return (
    <Tabs
      items={[
        { label: "Staff list", href: "/staff" },
        { label: "Add employee", href: "/staff/new" },
        { label: "Branch assignments", href: "/staff/branches" },
        { label: "Employment history", href: "/staff/history" },
      ]}
      actions={actions}
    />
  );
}