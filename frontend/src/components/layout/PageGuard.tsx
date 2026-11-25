"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";
import { NoPermission } from "@/components/users/NoPermission";
import { ACTION_LABELS, actionForPath, areaForPath } from "@/lib/access";

/**
 * Shows "no permission" instead of a page the user's role doesn't allow: a sub-tab without View,
 * a "…/new" page without Add, a "…/edit" page without Edit. Pages outside the catalog are always shown.
 * Django refuses the API calls too; this only keeps the screens honest.
 */
export function PageGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { canOpen } = useApp();
  if (canOpen(pathname)) return <>{children}</>;

  const area = areaForPath(pathname);
  const action = actionForPath(pathname);
  const what = area
    ? `${action === "view" ? "open" : ACTION_LABELS[action].toLowerCase()} ${area.module === area.label ? area.label : `${area.module} › ${area.label}`}`
    : "open this page";
  return <NoPermission what={what} />;
}
