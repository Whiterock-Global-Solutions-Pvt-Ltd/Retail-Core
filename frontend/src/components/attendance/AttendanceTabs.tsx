import type { ReactNode } from "react";
import { Tabs } from "@/components";

/** Sub-navigation for the Staff Attendance pages. The active tab follows the URL. */
export function AttendanceTabs({ actions }: { actions?: ReactNode }) {
  return (
    <div className="no-scrollbar overflow-x-auto">
      <Tabs
        items={[
          { label: "Daily attendance", href: "/attendance" },
          { label: "Weekly rota", href: "/attendance/rota" },
          { label: "Attendance history", href: "/attendance/history" },
          { label: "Overtime", href: "/attendance/overtime" },
          { label: "Staff leave", href: "/attendance/holidays" },
          { label: "Company holidays", href: "/attendance/company-holidays" },
          { label: "Hours approval", href: "/attendance/approvals" },
          { label: "Wage reports", href: "/attendance/wages" },
        ]}
        actions={actions}
      />
    </div>
  );
}