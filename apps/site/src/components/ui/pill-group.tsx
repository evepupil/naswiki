"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface PillOption<T extends string> {
  readonly value: T;
  readonly label: ReactNode;
  readonly disabled?: boolean;
  readonly title?: string;
}

export interface PillGroupProps<T extends string> {
  readonly options: readonly PillOption<T>[];
  readonly value: T;
  readonly onValueChange: (value: T) => void;
  readonly ariaLabel: string;
  readonly variant?: "pills" | "segmented";
  readonly size?: "xs" | "sm" | "md";
  readonly className?: string;
}

export function PillGroup<T extends string>({
  options,
  value,
  onValueChange,
  ariaLabel,
  variant = "pills",
  size = "sm",
  className,
}: PillGroupProps<T>) {
  const isSegmented = variant === "segmented";

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      data-slot="pill-group"
      className={cn(
        isSegmented
          ? "inline-flex items-center rounded-[var(--radius-pill)] border border-border bg-secondary p-0.5"
          : "flex flex-wrap items-center gap-1.5",
        className,
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        const isDisabled = option.disabled === true;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            disabled={isDisabled}
            title={option.title}
            onClick={() => {
              if (!isDisabled) {
                onValueChange(option.value);
              }
            }}
            className={cn(
              "inline-flex items-center justify-center rounded-[var(--radius-pill)] whitespace-nowrap transition-colors duration-150",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:cursor-not-allowed disabled:opacity-40",
              size === "xs" && "px-2 py-0.5 text-[11px] leading-[14px]",
              size === "sm" && "px-2.5 py-1 text-xs leading-4",
              size === "md" && "px-3.5 py-1.5 text-sm leading-5",
              isSegmented
                ? isActive
                  ? "bg-card font-semibold text-foreground shadow-[var(--shadow-pill)]"
                  : "font-medium text-muted-foreground hover:text-foreground"
                : isActive
                  ? "border border-brand bg-brand font-semibold text-brand-foreground"
                  : "border border-input bg-card font-medium text-foreground hover:border-brand",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
