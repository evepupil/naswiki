"use client";

import { Check, Globe } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { LOCALE_METADATA, SUPPORTED_LOCALES, switchLocalePath, type Locale } from "@/lib/i18n";

function preserveQueryAndHash(event: MouseEvent<HTMLAnchorElement>): void {
  const { search, hash } = window.location;
  if (search === "" && hash === "") {
    return;
  }
  event.currentTarget.href = `${event.currentTarget.pathname}${search}${hash}`;
}

export interface LanguageMenuProps {
  readonly locale: Locale;
  readonly ariaLabel: string;
  readonly className?: string;
}

/**
 * Header globe button opening a clean wiki-tpl 6-language switcher menu.
 */
export function LanguageMenu({ locale, ariaLabel, className }: LanguageMenuProps) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: globalThis.MouseEvent): void => {
      if (menuRef.current !== null && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "grid size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-muted",
          open && "bg-muted",
        )}
      >
        <Globe className="size-4" strokeWidth={2} aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-50 mt-2.5 w-56 rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-float"
        >
          {SUPPORTED_LOCALES.map((loc) => {
            const meta = LOCALE_METADATA[loc];
            const isCurrent = loc === locale;
            return (
              <a
                key={loc}
                role="menuitemradio"
                aria-checked={isCurrent}
                href={switchLocalePath(pathname, loc)}
                hrefLang={loc}
                lang={loc}
                onClick={(event) => {
                  preserveQueryAndHash(event);
                  setOpen(false);
                }}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted",
                  isCurrent ? "font-semibold text-foreground" : "text-popover-foreground",
                )}
              >
                <span>{meta.nativeName}</span>
                {isCurrent ? <Check className="size-4 text-foreground" strokeWidth={2.5} aria-hidden="true" /> : null}
              </a>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Footer language switcher aligned with wiki-tpl (opens upward).
 */
export function FooterLanguage({ locale, ariaLabel }: { readonly locale: Locale; readonly ariaLabel: string }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const currentMeta = LOCALE_METADATA[locale];

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: globalThis.MouseEvent): void => {
      if (menuRef.current !== null && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "-mx-2 inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-foreground transition-colors hover:bg-muted",
          open && "bg-muted",
        )}
      >
        <Globe className="size-4" strokeWidth={2} aria-hidden="true" />
        <span>{currentMeta.nativeName}</span>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 bottom-full z-50 mb-2 w-56 rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-float"
        >
          {SUPPORTED_LOCALES.map((loc) => {
            const meta = LOCALE_METADATA[loc];
            const isCurrent = loc === locale;
            return (
              <a
                key={loc}
                role="menuitemradio"
                aria-checked={isCurrent}
                href={switchLocalePath(pathname, loc)}
                hrefLang={loc}
                lang={loc}
                onClick={(event) => {
                  preserveQueryAndHash(event);
                  setOpen(false);
                }}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted",
                  isCurrent ? "font-semibold text-foreground" : "text-popover-foreground",
                )}
              >
                <span>{meta.nativeName}</span>
                {isCurrent ? <Check className="size-4 text-foreground" strokeWidth={2.5} aria-hidden="true" /> : null}
              </a>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
