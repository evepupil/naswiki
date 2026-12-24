"use client";

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

interface TabsContextValue {
  readonly activeValue: string;
  readonly setActiveValue: (value: string) => void;
  readonly baseId: string;
  readonly variant: "pill" | "underline";
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (ctx === null) {
    throw new Error("Tabs subcomponents must be used inside <Tabs>");
  }
  return ctx;
}

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onValueChange?: (value: string) => void;
  readonly variant?: "pill" | "underline";
  readonly children: ReactNode;
}

export function Tabs({
  value,
  defaultValue = "",
  onValueChange,
  variant = "pill",
  className,
  children,
  ...props
}: TabsProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const activeValue = value !== undefined ? value : uncontrolled;
  const baseId = useId();

  const setActiveValue = useCallback(
    (next: string) => {
      if (value === undefined) {
        setUncontrolled(next);
      }
      onValueChange?.(next);
    },
    [value, onValueChange],
  );

  const ctxValue = useMemo<TabsContextValue>(
    () => ({ activeValue, setActiveValue, baseId, variant }),
    [activeValue, setActiveValue, baseId, variant],
  );

  return (
    <TabsContext.Provider value={ctxValue}>
      <div data-slot="tabs" className={cn("flex flex-col gap-3", className)} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
}

export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  readonly children: ReactNode;
}

export function TabsList({ className, children, onKeyDown, ...props }: TabsListProps) {
  const { variant } = useTabsContext();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented) {
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") {
      return;
    }
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
    if (buttons.length === 0) {
      return;
    }
    const currentIndex = buttons.findIndex((btn) => btn === document.activeElement);
    let nextIndex = 0;
    if (event.key === "ArrowRight") {
      nextIndex = currentIndex >= 0 ? (currentIndex + 1) % buttons.length : 0;
    } else if (event.key === "ArrowLeft") {
      nextIndex = currentIndex >= 0 ? (currentIndex - 1 + buttons.length) % buttons.length : buttons.length - 1;
    } else if (event.key === "End") {
      nextIndex = buttons.length - 1;
    }
    const target = buttons[nextIndex];
    if (target !== undefined) {
      event.preventDefault();
      target.focus();
      target.click();
    }
  };

  return (
    <div
      role="tablist"
      data-slot="tabs-list"
      onKeyDown={handleKeyDown}
      className={cn(
        variant === "pill"
          ? "inline-flex flex-wrap items-center gap-1 rounded-[var(--radius-card)] border border-border bg-card p-1"
          : "flex flex-wrap items-center gap-4 border-b border-border",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface TabsTriggerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
  readonly value: string;
}

export function TabsTrigger({ value, className, disabled = false, children, onClick, ...props }: TabsTriggerProps) {
  const { activeValue, setActiveValue, baseId, variant } = useTabsContext();
  const isSelected = activeValue === value;

  return (
    <button
      id={`${baseId}-tab-${value}`}
      type="button"
      role="tab"
      data-slot="tabs-trigger"
      data-state={isSelected ? "active" : "inactive"}
      aria-selected={isSelected}
      aria-controls={`${baseId}-panel-${value}`}
      tabIndex={isSelected ? 0 : -1}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) {
          setActiveValue(value);
        }
      }}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150",
        "disabled:cursor-not-allowed disabled:opacity-40",
        variant === "pill"
          ? cn(
              "rounded-lg px-3.5 py-1.5",
              isSelected
                ? "bg-brand text-brand-foreground shadow-[var(--shadow-pill)]"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )
          : cn(
              "-mb-px border-b-2 px-1 pb-2.5",
              isSelected
                ? "border-brand text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            ),
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  readonly value: string;
}

export function TabsContent({ value, className, children, ...props }: TabsContentProps) {
  const { activeValue, baseId } = useTabsContext();
  if (activeValue !== value) {
    return null;
  }
  return (
    <div
      id={`${baseId}-panel-${value}`}
      role="tabpanel"
      data-slot="tabs-content"
      aria-labelledby={`${baseId}-tab-${value}`}
      tabIndex={0}
      className={cn("outline-none", className)}
      {...props}
    >
      {children}
    </div>
  );
}
