"use client";

import { HardDrive, MemoryStick, Search, Server, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import type { QuickSearchCategory, QuickSearchItem } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { localeHref, type Locale } from "@/lib/i18n";

export interface QuickSearchLabels {
  readonly placeholder: string;
  readonly noResultsTemplate: string;
  readonly close: string;
  readonly clear: string;
  readonly categoryAll: string;
  readonly categoryNas: string;
  readonly categoryHdd: string;
  readonly categoryRam: string;
}

export interface QuickSearchModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly locale: Locale;
  readonly items: readonly QuickSearchItem[];
  readonly labels: QuickSearchLabels;
}

const MAX_VISIBLE_RESULTS = 24;

export function QuickSearchModal({ open, onClose, locale, items, labels }: QuickSearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | QuickSearchCategory>("all");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) {
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    const handleGlobalKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleGlobalKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleGlobalKey);
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const terms = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 0);

    const matched: QuickSearchItem[] = [];
    for (const item of items) {
      if (category !== "all" && item.category !== category) {
        continue;
      }
      if (terms.length > 0 && !terms.every((term) => item.keywords.includes(term))) {
        continue;
      }
      matched.push(item);
      if (matched.length >= MAX_VISIBLE_RESULTS) {
        break;
      }
    }
    return matched;
  }, [items, query, category]);

  const clampedActiveIndex = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  if (!open) {
    return null;
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (event.key === "Enter") {
      const selected = filtered[clampedActiveIndex];
      if (selected !== undefined) {
        event.preventDefault();
        onClose();
        router.push(localeHref(locale, selected.routePath));
      }
    }
  };

  const categoryButtons: readonly { readonly id: "all" | QuickSearchCategory; readonly label: string }[] = [
    { id: "all", label: labels.categoryAll },
    { id: "nas", label: labels.categoryNas },
    { id: "hdd", label: labels.categoryHdd },
    { id: "ram", label: labels.categoryRam },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={labels.placeholder}
      className="fixed inset-0 z-50 flex items-start justify-center bg-foreground/30 p-4 pt-[10vh] backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-[var(--radius-panel)] border border-border bg-popover text-popover-foreground shadow-[var(--shadow-float)]">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={labels.placeholder}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              aria-label={labels.clear}
              className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              {labels.clear}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-secondary/40 px-4 py-2">
          {categoryButtons.map((btn) => {
            const isActive = category === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  setCategory(btn.id);
                  setActiveIndex(0);
                }}
                className={cn(
                  "rounded-[var(--radius-pill)] px-2.5 py-0.5 text-xs font-medium transition-colors duration-150",
                  isActive
                    ? "bg-brand text-brand-foreground"
                    : "border border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              {labels.noResultsTemplate.replace("{query}", query)}
            </div>
          ) : (
            <ul role="listbox" className="flex flex-col gap-0.5">
              {filtered.map((item, idx) => {
                const isSelected = idx === clampedActiveIndex;
                const Icon = item.category === "nas" ? Server : item.category === "hdd" ? HardDrive : MemoryStick;
                return (
                  <li key={item.id} role="option" aria-selected={isSelected}>
                    <Link
                      href={localeHref(locale, item.routePath)}
                      onClick={onClose}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150",
                        isSelected ? "bg-secondary text-foreground" : "hover:bg-secondary/60",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-brand">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-foreground">{item.title}</div>
                          <div className="spec-mono truncate text-xs text-muted-foreground">{item.subtitle}</div>
                        </div>
                      </div>
                      {item.badge !== undefined &&
                        (item.badgeTone !== undefined ? (
                          <StatusBadge status={item.badgeTone} label={item.badge} />
                        ) : (
                          <Badge variant="neutral" className="spec-mono shrink-0">
                            {item.badge}
                          </Badge>
                        ))}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
