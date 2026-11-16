"use client";

import { Button } from "./Button";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  /** e.g. "shops", "sales records" */
  noun?: string;
  onPageChange: (page: number) => void;
  note?: string;
}

export function Pagination({ page, pageSize, total, noun = "records", onPageChange, note }: PaginationProps) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const last = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3.5 text-[13px] text-muted">
      <span>
        Showing {from}–{to} of {total.toLocaleString()} {noun}
        {note && <> · {note}</>}
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= last} onClick={() => onPageChange(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}
