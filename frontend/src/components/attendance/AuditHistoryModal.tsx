"use client";

import { History } from "lucide-react";
import { Button, Modal } from "@/components";
import { formatDateTime, formatDay } from "@/lib/utils/dates";
import type { AttendanceRecord } from "@/lib/attendance";

/** Shows every change made to an attendance record, newest first. */
export function AuditHistoryModal({
  record,
  employeeName,
  onClose,
}: {
  record: AttendanceRecord;
  employeeName: string;
  onClose: () => void;
}) {
  const entries = [...record.history].reverse();

  return (
    <Modal
      open
      onClose={onClose}
      title={`Change history · ${record.id}`}
      description={`${employeeName} · ${formatDay(record.date)}`}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <ol className="flex flex-col gap-4">
        {entries.map((h, i) => (
          <li key={`${h.at}-${i}`} className="flex gap-3">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <History className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 text-sm">
              <p className="text-ink">{h.change}</p>
              <p className="text-xs text-muted">
                {h.by} · {formatDateTime(h.at)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Modal>
  );
}