"use client";

import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange"> {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly onValueChange: (value: number) => void;
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onValueChange,
  className,
  disabled = false,
  ...props
}: SliderProps) {
  return (
    <input
      type="range"
      data-slot="slider"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(event) => {
        const next = Number(event.target.value);
        if (Number.isFinite(next)) {
          onValueChange(next);
        }
      }}
      className={cn("homenas-slider h-5 w-full", className)}
      {...props}
    />
  );
}
