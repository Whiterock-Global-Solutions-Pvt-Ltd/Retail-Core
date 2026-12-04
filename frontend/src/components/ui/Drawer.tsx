"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Buttons pinned to the bottom of the drawer. */
  footer?: ReactNode;
  /** 600px instead of 480px, for forms with item lines */
  wide?: boolean;
  /** 960px, for forms shown in two columns side by side (wins over `wide`) */
  extraWide?: boolean;
}

const width = (wide?: boolean, extraWide?: boolean) =>
  extraWide
    ? "w-[min(960px,100%)]"
    : wide
      ? "w-[min(600px,100%)]"
      : "w-[min(480px,100%)]";

/**
 * A panel that slides in from the right, built on the native <dialog> element
 * (Esc to close, focus stays inside, the page behind is dimmed). Click the dim area to close.
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide,
  extraWide,
}: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open) {
      // A dialog left open on a page Next.js kept in the background is no longer modal: reopen it properly.
      if (d.open && !d.matches(":modal")) d.close();
      if (!d.open) d.showModal();
    } else if (d.open) {
      d.close();
    }
    // Close it when the page is left or hidden, so it never stays on top of the next page.
    return () => {
      if (d.open) d.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      // Ignore a "close" that arrives after the dialog was already reopened (React dev mode runs effects twice).
      onClose={() => {
        if (!ref.current?.open) onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none ${width(wide, extraWide)} max-w-none border-0 border-l border-line bg-surface p-0 text-ink shadow-2xl transition-transform duration-200 ease-out backdrop:bg-sidebar/50 backdrop:backdrop-blur-sm starting:open:translate-x-full`}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-muted">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-gray-100"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {children}
        </div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2.5 border-t border-line px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}
