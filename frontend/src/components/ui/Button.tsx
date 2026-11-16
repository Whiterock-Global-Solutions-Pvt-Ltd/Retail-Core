import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  secondary: "border border-line-strong bg-surface text-ink-2 hover:bg-gray-50",
  ghost: "text-ink-2 hover:bg-gray-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[13px]",
  md: "h-11 px-[18px] text-sm",
  lg: "h-12 px-6 text-[15px]",
};

interface BaseProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

type ButtonProps = BaseProps & Omit<ComponentProps<"button">, keyof BaseProps> & { href?: undefined };
type LinkButtonProps = BaseProps & { href: string };

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );
}

/** A button, or a link styled as one when `href` is given. */
export function Button(props: ButtonProps | LinkButtonProps) {
  const { variant, size, icon, className, children } = props;
  const classes = buttonClasses(variant, size, className);

  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={classes}>
        {icon}
        {children}
      </Link>
    );
  }

  const rest: Omit<ButtonProps, keyof BaseProps> = { ...props };
  for (const k of ["variant", "size", "icon", "className", "children"] as const) delete (rest as Record<string, unknown>)[k];
  return (
    <button {...rest} type={props.type ?? "button"} className={classes}>
      {icon}
      {children}
    </button>
  );
}

interface IconButtonProps extends Omit<ComponentProps<"button">, "children"> {
  /** Required: read out by screen readers. */
  label: string;
  icon: ReactNode;
  tone?: "default" | "danger";
}

/** Square 36px icon button, used for table row actions. */
export function IconButton({ label, icon, tone = "default", className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-lg border border-line bg-surface hover:bg-gray-50",
        tone === "danger" ? "text-red-700" : "text-ink-2",
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
}
