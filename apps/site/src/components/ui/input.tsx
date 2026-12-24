import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly error?: boolean;
  readonly mono?: boolean;
}

export function Input({ className, error = false, mono = false, type = "text", ...props }: InputProps) {
  return (
    <input
      type={type}
      data-slot="input"
      aria-invalid={error || undefined}
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground",
        "transition-colors duration-150",
        "hover:border-input-hover focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:bg-secondary disabled:opacity-50",
        error ? "border-danger-accent text-danger-fg" : "border-input",
        (mono || type === "number") && "spec-mono",
        className,
      )}
      {...props}
    />
  );
}
