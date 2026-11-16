import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  /** Small text above the title, e.g. the module name. */
  eyebrow?: string;
  /** Shows "← label" above the title instead of the eyebrow. */
  back?: { href: string; label: string };
  /** Buttons on the right. */
  actions?: ReactNode;
}

export function PageHeader({ title, eyebrow, back, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        {back ? (
          <Link href={back.href} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand hover:text-brand-hover">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {back.label}
          </Link>
        ) : (
          eyebrow && <p className="text-[13px] text-muted">{eyebrow}</p>
        )}
        <h1 className="text-[28px] font-bold leading-tight">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </header>
  );
}
