import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium",
    "transition-[background-color,border-color,color,filter,transform] duration-150",
    "active:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  ].join(" "),
  {
    variants: {
      variant: {
        brand: "bg-brand text-brand-foreground hover:brightness-92 shadow-[var(--shadow-pill)]",
        primary: "bg-primary text-primary-foreground hover:brightness-92 shadow-[var(--shadow-pill)]",
        secondary: "bg-secondary text-secondary-foreground hover:bg-border/70",
        outline: "border border-input bg-card text-foreground hover:border-brand hover:text-brand",
        ghost: "bg-transparent text-foreground hover:bg-secondary",
        danger: "bg-danger-accent text-destructive-foreground hover:brightness-92",
      },
      size: {
        xs: "h-7 px-2.5 text-xs",
        sm: "h-8 px-3 text-xs",
        md: "h-9 px-4 text-sm",
        lg: "h-10 px-5 text-sm",
        icon: "h-9 w-9 p-0",
      },
      error: {
        true: "border-danger-accent ring-1 ring-danger-accent",
        false: "",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "md",
      error: false,
    },
  },
);

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled">, VariantProps<typeof buttonVariants> {
  readonly disabled?: boolean;
  readonly loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  error = false,
  loading = false,
  disabled = false,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      data-slot="button"
      data-loading={loading ? "true" : undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size, error }), className)}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
