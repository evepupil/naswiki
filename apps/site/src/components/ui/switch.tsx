"use client";

import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "role"> {
  readonly checked: boolean;
  readonly onCheckedChange: (checked: boolean) => void;
  readonly label?: string;
}

export function Switch({ checked, onCheckedChange, disabled = false, label, className, id, ...props }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      data-slot="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        if (!disabled) {
          onCheckedChange(!checked);
        }
      }}
      className={cn(
        "inline-flex h-5 w-9 shrink-0 items-center rounded-[var(--radius-pill)] border p-0.5 transition-colors duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-45",
        checked ? "border-brand bg-brand" : "border-input bg-secondary",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "block h-3.5 w-3.5 rounded-[var(--radius-pill)] bg-card shadow-[var(--shadow-pill)] transition-transform duration-150",
          checked ? "translate-x-4" : "translate-x-0",
        )}
      />
    </button>
  );
}
