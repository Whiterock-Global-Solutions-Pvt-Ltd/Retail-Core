"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
}

/** Accessible dialog built on the native <dialog> element (Esc and focus trapping come for free). */
export function Modal({ open, onClose, title, description, children, footer }: ModalProps) {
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
      className="m-auto w-[min(520px,calc(100%-32px))] rounded-2xl border border-line/70 bg-surface p-0 text-ink shadow-xl backdrop:bg-sidebar/50 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-gray-100">
            <X className="size-5" />
          </button>
        </div>
        {children}
        {footer && <div className="flex flex-wrap justify-end gap-2.5 pt-2">{footer}</div>}
      </div>
    </dialog>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

/** "Delete this record?" style confirmation. */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = "Confirm", danger }: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={message}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
