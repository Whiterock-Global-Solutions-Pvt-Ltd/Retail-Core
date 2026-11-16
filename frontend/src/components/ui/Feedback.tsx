import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Circle, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "./Card";

export function EmptyState({
  title,
  message,
  action,
  icon,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-gray-100 text-muted">
        {icon ?? <Inbox className="size-6" aria-hidden="true" />}
      </span>
      <h2 className="text-base font-semibold">{title}</h2>
      {message && <p className="max-w-md text-sm text-muted">{message}</p>}
      {action}
    </div>
  );
}

export type CheckState = "done" | "warning" | "todo";

/** Validation / workflow list shown beside forms. */
export function Checklist({ title, items }: { title: string; items: { state: CheckState; text: ReactNode }[] }) {
  return (
    <Card>
      <h2 className="text-[15px] font-semibold">{title}</h2>
      <ul className="flex flex-col gap-3 text-[13px]">
        {items.map((it, i) => (
          <li
            key={i}
            className={cn(
              "flex items-start gap-2.5",
              it.state === "warning" && "text-amber-800",
              it.state === "todo" && "text-muted",
            )}
          >
            {it.state === "done" && <CheckCircle2 className="size-[18px] shrink-0 text-green-700" aria-hidden="true" />}
            {it.state === "warning" && <AlertCircle className="size-[18px] shrink-0 text-amber-600" aria-hidden="true" />}
            {it.state === "todo" && <Circle className="size-[18px] shrink-0 text-gray-400" aria-hidden="true" />}
            <span>{it.text}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Inline message box. */
export function Alert({ tone = "info", children }: { tone?: "info" | "warning" | "danger" | "success"; children: ReactNode }) {
  const styles = {
    info: "border-blue-200 bg-blue-50 text-blue-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    danger: "border-red-200 bg-red-50 text-red-900",
    success: "border-green-200 bg-green-50 text-green-900",
  };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("rounded-lg border px-4 py-3 text-sm", styles[tone])}>
      {children}
    </div>
  );
}

/** Numbered workflow steps, e.g. Enter → Validate → Submit → Approve. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol aria-label="Progress" className="flex flex-wrap gap-2">
      {steps.map((s, i) => (
        <li
          key={s}
          aria-current={i === current ? "step" : undefined}
          className={cn(
            "flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px]",
            i === current ? "bg-brand font-semibold text-white" : "border border-line bg-surface font-medium text-muted",
            i < current && "text-green-700",
          )}
        >
          <span>{i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}
