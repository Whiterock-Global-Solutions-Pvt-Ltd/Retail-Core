import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ children, className, padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={cn("flex flex-col gap-3.5 rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in", padded && "p-5", className)}>
      {children}
    </section>
  );
}

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Label / value rows, e.g. "Created by — Super Admin". */
export function KeyValueList({ title, items }: { title?: string; items: { label: ReactNode; value: ReactNode }[] }) {
  return (
    <Card>
      {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
      <dl className="flex flex-col gap-2.5 text-[13px]">
        {items.map((item, i) => (
          <div key={i} className="flex justify-between gap-3">
            <dt className="text-muted">{item.label}</dt>
            <dd className="text-right font-medium">{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** Main column + narrow side column that stacks on small screens. */
export function TwoColumn({ main, aside }: { main: ReactNode; aside: ReactNode }) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-5">{main}</div>
      <aside className="flex min-w-0 flex-col gap-4">{aside}</aside>
    </div>
  );
}
