"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ProductTile } from "@/components/catalog/ProductTile";
import { Badge, StatusBadge } from "@/components/ui/badge";
import type { QuickSearchItem } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import { localeHref, type Locale } from "@/lib/i18n";
import type { SiteImageMeta } from "@/lib/media";
import { filterSearchSuggestions } from "@/lib/search-filter";

export { filterSearchSuggestions } from "@/lib/search-filter";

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

export interface SearchPillProps {
  readonly locale: Locale;
  readonly items?: readonly QuickSearchItem[];
  readonly placeholder: string;
  readonly submitLabel: string;
  readonly noResultsTemplate?: string;
  readonly className?: string;
}

let cachedSearchIndexPromise: Promise<readonly QuickSearchItem[]> | null = null;
let cachedSearchIndexItems: readonly QuickSearchItem[] | null = null;

function loadSearchIndex(): Promise<readonly QuickSearchItem[]> {
  if (cachedSearchIndexItems !== null) {
    return Promise.resolve(cachedSearchIndexItems);
  }
  if (cachedSearchIndexPromise === null) {
    cachedSearchIndexPromise = fetch("/search-index.json")
      .then((res) =>
        res.ok ? (res.json() as Promise<{ readonly items?: readonly QuickSearchItem[] }>) : { items: [] },
      )
      .then((payload) => {
        const loaded = Array.isArray(payload.items) ? payload.items : [];
        cachedSearchIndexItems = loaded;
        return loaded;
      })
      .catch(() => {
        cachedSearchIndexPromise = null;
        return [];
      });
  }
  return cachedSearchIndexPromise;
}

function resolveSearchThumb(item: QuickSearchItem): SiteImageMeta | null {
  if (item.image !== undefined && item.image !== null) {
    return item.image;
  }
  if (item.thumbSrc !== undefined && item.thumbSrc.length > 0) {
    return {
      src: item.thumbSrc,
      width: item.thumbWidth ?? 300,
      height: item.thumbHeight ?? 300,
      alt: item.title,
      opaque: false,
      background: "#ffffff",
    };
  }
  return null;
}

/**
 * Centered floating pill quick-search bar:
 * - On-demand fetch of `/search-index.json` (with Chinese/multilingual aliases and feature tags),
 *   preventing ~115 KB from being duplicated into every static HTML/RSC payload.
 */
export function SearchPill({ locale, items, placeholder, submitLabel, noResultsTemplate, className }: SearchPillProps) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [fetchedItems, setFetchedItems] = useState<readonly QuickSearchItem[]>(() => cachedSearchIndexItems ?? []);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const listId = useId();

  const sourceItems = items ?? fetchedItems;
  const suggestions = useMemo(() => filterSearchSuggestions(sourceItems, text), [sourceItems, text]);
  const showDropdown = open && (loading || suggestions.length > 0 || text.trim().length > 0);

  const ensureIndexLoaded = (): void => {
    if (items !== undefined || cachedSearchIndexItems !== null) {
      if (cachedSearchIndexItems !== null && fetchedItems.length === 0) {
        setFetchedItems(cachedSearchIndexItems);
      }
      return;
    }
    setLoading(true);
    void loadSearchIndex().then((loaded) => {
      setFetchedItems(loaded);
      setLoading(false);
    });
  };

  useEffect(() => {
    const onGlobalKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
      ensureIndexLoaded();
      setOpen(true);
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent): void => {
      if (containerRef.current !== null && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setActive(-1);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function navigateToCatalogQuery(raw: string): void {
    setOpen(false);
    setActive(-1);
    const q = raw.trim();
    const destination =
      q.length === 0 ? localeHref(locale, "/nas/") : localeHref(locale, `/nas/?q=${encodeURIComponent(q)}`);
    router.push(destination);
  }

  function navigateToItem(item: QuickSearchItem): void {
    setOpen(false);
    setActive(-1);
    router.push(localeHref(locale, item.routePath));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (suggestions.length === 0) {
        return;
      }
      setOpen(true);
      const last = suggestions.length - 1;
      if (event.key === "ArrowDown") {
        setActive((idx) => (idx >= last ? -1 : idx + 1));
      } else {
        setActive((idx) => (idx <= -1 ? last : idx - 1));
      }
    } else if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
      inputRef.current?.blur();
    }
  }

  const activeItem = active >= 0 ? suggestions[active] : undefined;

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (activeItem !== undefined) {
            navigateToItem(activeItem);
          } else {
            navigateToCatalogQuery(text);
          }
        }}
        className="flex h-11 w-full items-center rounded-full border border-input bg-card shadow-pill transition-shadow hover:shadow-float focus-within:shadow-float md:h-12"
      >
        <label htmlFor={inputId} className="sr-only">
          {placeholder}
        </label>
        <Search
          className="ml-3.5 size-4 shrink-0 text-muted-foreground md:hidden"
          strokeWidth={2.5}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeItem !== undefined ? `${listId}-${String(active)}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          value={text}
          placeholder={placeholder}
          onChange={(event) => {
            ensureIndexLoaded();
            setText(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => {
            ensureIndexLoaded();
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 rounded-full bg-transparent pr-2 pl-2.5 text-sm font-medium text-foreground placeholder:font-normal placeholder:text-muted-foreground focus-visible:outline-none md:pl-5 [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          aria-label={submitLabel}
          className="mr-1.5 grid size-8 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground transition hover:brightness-95 md:size-9"
        >
          <Search className="size-4" strokeWidth={2.75} aria-hidden="true" />
        </button>
      </form>

      {showDropdown ? (
        <div className="absolute top-full left-0 z-50 mt-2.5 w-[min(92vw,420px)] overflow-hidden rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-float md:right-0 md:left-auto">
          {loading && sourceItems.length === 0 ? (
            <div className="px-3 py-5 text-center text-sm text-muted-foreground">...</div>
          ) : suggestions.length === 0 ? (
            <div className="px-3 py-5 text-center text-sm text-muted-foreground">
              {noResultsTemplate
                ? noResultsTemplate.replace("{query}", text.trim())
                : `No matches for "${text.trim()}".`}
            </div>
          ) : (
            <ul id={listId} role="listbox" aria-label={placeholder} className="max-h-[60vh] overflow-y-auto">
              {suggestions.map((item, idx) => {
                const isSelected = idx === active;
                return (
                  <li key={item.id} id={`${listId}-${String(idx)}`} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActive(idx)}
                      onClick={() => navigateToItem(item)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl p-2 text-left transition-colors hover:bg-muted",
                        isSelected && "bg-muted",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <ProductTile
                          image={resolveSearchThumb(item)}
                          alt=""
                          fit="contain"
                          sizes="48px"
                          fallbackKind={item.category}
                          className="size-11 shrink-0 rounded-lg ring-1 ring-border/70"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-foreground">{item.title}</span>
                          <span className="block truncate text-xs text-muted-foreground">{item.subtitle}</span>
                        </span>
                      </span>
                      {item.badge !== undefined ? (
                        item.badgeTone !== undefined ? (
                          <StatusBadge status={item.badgeTone} label={item.badge} className="shrink-0" />
                        ) : (
                          <Badge variant="neutral" className="spec-mono shrink-0 text-[11px]">
                            {item.badge}
                          </Badge>
                        )
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
