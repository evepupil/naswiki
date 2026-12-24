"use client";

import { ChevronDown } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

interface AccordionContextValue {
  readonly openItems: ReadonlySet<string>;
  readonly toggleItem: (value: string) => void;
  readonly baseId: string;
}

const AccordionContext = createContext<AccordionContextValue | null>(null);
const AccordionItemContext = createContext<string | null>(null);

function useAccordionContext(): AccordionContextValue {
  const ctx = useContext(AccordionContext);
  if (ctx === null) {
    throw new Error("Accordion subcomponents must be used inside <Accordion>");
  }
  return ctx;
}

function useAccordionItemValue(): string {
  const value = useContext(AccordionItemContext);
  if (value === null) {
    throw new Error("AccordionTrigger and AccordionContent must be used inside <AccordionItem>");
  }
  return value;
}

export interface AccordionProps extends HTMLAttributes<HTMLDivElement> {
  readonly type?: "single" | "multiple";
  readonly defaultOpen?: readonly string[];
  readonly children: ReactNode;
}

export function Accordion({ type = "multiple", defaultOpen = [], className, children, ...props }: AccordionProps) {
  const [openItems, setOpenItems] = useState<ReadonlySet<string>>(() => new Set(defaultOpen));
  const baseId = useId();

  const toggleItem = useCallback(
    (value: string) => {
      setOpenItems((prev) => {
        const next = new Set(prev);
        if (next.has(value)) {
          next.delete(value);
        } else {
          if (type === "single") {
            next.clear();
          }
          next.add(value);
        }
        return next;
      });
    },
    [type],
  );

  const ctx = useMemo<AccordionContextValue>(
    () => ({ openItems, toggleItem, baseId }),
    [openItems, toggleItem, baseId],
  );

  return (
    <AccordionContext.Provider value={ctx}>
      <div
        data-slot="accordion"
        className={cn("divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card", className)}
        {...props}
      >
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  readonly value: string;
}

export function AccordionItem({ value, className, children, ...props }: AccordionItemProps) {
  return (
    <AccordionItemContext.Provider value={value}>
      <div data-slot="accordion-item" className={cn("px-4", className)} {...props}>
        {children}
      </div>
    </AccordionItemContext.Provider>
  );
}

export interface AccordionTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly children: ReactNode;
}

export function AccordionTrigger({ className, children, onClick, ...props }: AccordionTriggerProps) {
  const { openItems, toggleItem, baseId } = useAccordionContext();
  const value = useAccordionItemValue();
  const isOpen = openItems.has(value);

  return (
    <button
      id={`${baseId}-trigger-${value}`}
      type="button"
      data-slot="accordion-trigger"
      data-state={isOpen ? "open" : "closed"}
      aria-expanded={isOpen}
      aria-controls={`${baseId}-content-${value}`}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          toggleItem(value);
        }
      }}
      className={cn(
        "flex w-full items-center justify-between gap-3 py-3.5 text-left text-[15px] leading-[22px] font-medium text-foreground",
        "transition-colors duration-150 hover:text-brand",
        className,
      )}
      {...props}
    >
      <span className="break-long-word min-w-0 flex-1">{children}</span>
      <ChevronDown
        className={cn(
          "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
          isOpen && "rotate-180",
        )}
        aria-hidden="true"
      />
    </button>
  );
}

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {
  readonly children: ReactNode;
}

export function AccordionContent({ className, children, ...props }: AccordionContentProps) {
  const { openItems, baseId } = useAccordionContext();
  const value = useAccordionItemValue();
  const isOpen = openItems.has(value);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      id={`${baseId}-content-${value}`}
      role="region"
      data-slot="accordion-content"
      aria-labelledby={`${baseId}-trigger-${value}`}
      className={cn("pb-4 text-sm leading-6 text-muted-foreground", className)}
      {...props}
    >
      {children}
    </div>
  );
}
