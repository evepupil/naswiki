import { ChevronDown } from "lucide-react";
import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly error?: boolean;
  readonly containerClassName?: string;
}

export function Select({ className, containerClassName, error = false, children, ...props }: SelectProps) {
  return (
    <div className={cn("relative w-full", containerClassName)}>
      <select
        data-slot="select"
        aria-invalid={error || undefined}
        className={cn(
          "h-9 w-full min-w-0 appearance-none rounded-lg border bg-card py-1.5 pr-8 pl-3 text-sm text-foreground",
          "transition-colors duration-150",
          "hover:border-input-hover focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring",
          "disabled:cursor-not-allowed disabled:bg-secondary disabled:opacity-50",
          error ? "border-danger-accent" : "border-input",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}
