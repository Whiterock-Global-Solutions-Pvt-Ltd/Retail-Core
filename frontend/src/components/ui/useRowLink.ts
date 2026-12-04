"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

/**
 * Click anywhere on a table row or card → open its page (instead of a separate "View" eye button).
 * Links, buttons and form controls inside the row still do their own thing, and selecting text
 * doesn't navigate. Keep one real link in the row (ID or name) for keyboard and middle-click users.
 *
 *   const openRow = useRowLink();
 *   <tr onClick={(e) => openRow(e, `/users/${u.id}`)} className={rowLinkClass}>
 */
export function useRowLink() {
  const router = useRouter();
  return (e: MouseEvent, href: string) => {
    if (isInnerControlClick(e)) return;
    router.push(href);
  };
}

/** True when the click was on a link / button / field inside the row, or the user is selecting text. */
export function isInnerControlClick(e: MouseEvent): boolean {
  if ((e.target as HTMLElement).closest("a, button, input, select, textarea, label, dialog, [role=dialog]")) return true;
  return !!window.getSelection()?.toString();
}

/** Pointer cursor for rows / cards that open on click. */
export const rowLinkClass = "cursor-pointer";
