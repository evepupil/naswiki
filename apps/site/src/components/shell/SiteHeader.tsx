"use client";

import type { MarketRegion } from "@homenas/catalog";
import { ChevronDown, Globe, Menu, Moon, Search, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { QuickSearchItem } from "@/lib/catalog-data";
import { cn } from "@/lib/cn";
import {
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  localeHref,
  stripLocalePrefix,
  switchLocalePath,
  type Locale,
} from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences-context";
import { QuickSearchModal, type QuickSearchLabels } from "./QuickSearchModal";

export interface SiteHeaderLabels {
  readonly siteName: string;
  readonly navScreener: string;
  readonly navTco: string;
  readonly navMigration: string;
  readonly navCatalog: string;
  readonly navDrives: string;
  readonly navCompare: string;
  readonly navMemory: string;
  readonly navBrands: string;
  readonly navGuides: string;
  readonly navOpenData: string;
  readonly searchPlaceholder: string;
  readonly searchShortcut: string;
  readonly regionLabel: string;
  readonly themeLabel: string;
  readonly themeLight: string;
  readonly themeDark: string;
  readonly localeLabel: string;
  readonly menuOpen: string;
  readonly menuClose: string;
  readonly quickSearch: QuickSearchLabels;
}

export interface SiteHeaderProps {
  readonly locale: Locale;
  readonly searchItems: readonly QuickSearchItem[];
  readonly labels: SiteHeaderLabels;
}

type HeaderRegionSegment = "US" | "EU" | "JP";

const REGION_SEGMENTS: readonly {
  readonly id: HeaderRegionSegment;
  readonly label: string;
  readonly targetRegion: MarketRegion;
}[] = [
  { id: "US", label: "US $", targetRegion: "US" },
  { id: "EU", label: "EU €", targetRegion: "DE" },
  { id: "JP", label: "JP ¥", targetRegion: "JP" },
];

function resolveActiveRegionSegment(region: MarketRegion, currency: string): HeaderRegionSegment {
  if (region === "JP" || currency === "JPY") {
    return "JP";
  }
  if (region === "DE" || region === "EU" || region === "UK" || currency === "EUR" || currency === "GBP") {
    return "EU";
  }
  return "US";
}

function NasBayLogoMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="h-7 w-7 shrink-0 text-brand"
    >
      <rect x="2" y="3" width="24" height="22" rx="4" stroke="currentColor" strokeWidth="2" />
      <line x1="2" y1="8.5" x2="26" y2="8.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="5.5" y="11.5" width="3.5" height="10" rx="1" fill="currentColor" />
      <rect x="10.5" y="11.5" width="3.5" height="10" rx="1" fill="currentColor" fillOpacity="0.82" />
      <rect x="15.5" y="11.5" width="3.5" height="10" rx="1" fill="currentColor" fillOpacity="0.64" />
      <rect x="20.5" y="11.5" width="2" height="10" rx="1" fill="currentColor" fillOpacity="0.45" />
      <circle cx="6.2" cy="5.75" r="1" fill="currentColor" />
      <circle cx="9.6" cy="5.75" r="1" fill="currentColor" />
    </svg>
  );
}

export function SiteHeader({ locale, searchItems, labels }: SiteHeaderProps) {
  const pathname = usePathname() ?? "/";
  const { region, currency, theme, setRegion, setTheme } = usePreferences();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localeMenuOpen, setLocaleMenuOpen] = useState(false);
  const localeRef = useRef<HTMLDivElement>(null);

  const canonicalPath = stripLocalePrefix(pathname).path;
  const activeRegionSegment = resolveActiveRegionSegment(region, currency);

  const primaryNav = [
    { href: "/screener/", label: labels.navScreener, matchPrefix: "/screener" },
    { href: "/tco-calculator/", label: labels.navTco, matchPrefix: "/tco-calculator" },
    { href: "/migration/", label: labels.navMigration, matchPrefix: "/migration" },
    { href: "/nas/", label: labels.navCatalog, matchPrefix: "/nas" },
    { href: "/drives/", label: labels.navDrives, matchPrefix: "/drives" },
    { href: "/compare/", label: labels.navCompare, matchPrefix: "/compare" },
  ] as const;

  const secondaryDrawerNav = [
    { href: "/memory/", label: labels.navMemory },
    { href: "/brands/", label: labels.navBrands },
    { href: "/guides/", label: labels.navGuides },
    { href: "/data/", label: labels.navOpenData },
  ] as const;

  // Bind "/" shortcut to open quick search unless typing inside a form element
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close locale dropdown on outside click or Escape
  useEffect(() => {
    if (!localeMenuOpen) {
      return;
    }
    const handlePointerDown = (event: MouseEvent): void => {
      if (localeRef.current !== null && !localeRef.current.contains(event.target as Node)) {
        setLocaleMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setLocaleMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [localeMenuOpen]);

  const cycleMobileRegion = (): void => {
    const idx = REGION_SEGMENTS.findIndex((seg) => seg.id === activeRegionSegment);
    const next = REGION_SEGMENTS[(idx + 1) % REGION_SEGMENTS.length];
    if (next !== undefined) {
      setRegion(next.targetRegion);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-[var(--header-height)] w-full border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full w-full max-w-[var(--container-max)] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
          {/* Left: Brand Mark + Wordmark */}
          <Link
            href={localeHref(locale, "/")}
            className="flex shrink-0 items-center gap-2 rounded-lg py-1 text-foreground transition-opacity hover:opacity-90"
          >
            <NasBayLogoMark />
            <span className="text-[18px] leading-6 font-bold tracking-tight sm:text-[20px]">{labels.siteName}</span>
          </Link>

          {/* Center: 6 Primary Nav Links (>= 1024px) */}
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex xl:gap-2">
            {primaryNav.map((item) => {
              const isActive = canonicalPath === item.matchPrefix || canonicalPath.startsWith(`${item.matchPrefix}/`);
              return (
                <Link
                  key={item.href}
                  href={localeHref(locale, item.href)}
                  className={cn(
                    "relative px-2.5 py-2 text-[14px] leading-5 font-medium whitespace-nowrap transition-colors duration-150",
                    isActive ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                  {isActive && <span className="absolute right-2.5 bottom-0 left-2.5 h-0.5 rounded-full bg-brand" />}
                </Link>
              );
            })}
          </nav>

          {/* Right: Quick Search + Region/Currency + Theme + Locale + Mobile Drawer Trigger */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Desktop / Tablet Search Pill */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={labels.searchShortcut}
              className="hidden h-9 w-36 items-center justify-between gap-2 rounded-[var(--radius-pill)] border border-input bg-background px-3 text-xs text-muted-foreground shadow-[var(--shadow-pill)] transition-colors hover:border-brand hover:text-foreground sm:inline-flex xl:w-44"
            >
              <span className="flex min-w-0 items-center gap-1.5 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{labels.searchPlaceholder}</span>
              </span>
              <kbd className="spec-mono rounded border border-border bg-card px-1.5 py-0.5 text-[10px] leading-none text-muted-foreground">
                /
              </kbd>
            </button>

            {/* Mobile Search Icon Button (< 640px) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={labels.searchShortcut}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-pill)] border border-input bg-card text-foreground sm:hidden"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Region / Currency Segmented Toggle (>= 640px) */}
            <div
              role="radiogroup"
              aria-label={labels.regionLabel}
              className="hidden items-center rounded-[var(--radius-pill)] border border-border bg-secondary p-0.5 sm:inline-flex"
            >
              {REGION_SEGMENTS.map((seg) => {
                const isSelected = activeRegionSegment === seg.id;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setRegion(seg.targetRegion)}
                    className={cn(
                      "rounded-[var(--radius-pill)] px-2 py-1 text-xs leading-none whitespace-nowrap transition-colors duration-150",
                      isSelected
                        ? "bg-card font-semibold text-brand shadow-[var(--shadow-pill)]"
                        : "font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {seg.label}
                  </button>
                );
              })}
            </div>

            {/* Compact Region Button (< 640px) */}
            <button
              type="button"
              onClick={cycleMobileRegion}
              aria-label={labels.regionLabel}
              className="spec-mono inline-flex h-8 items-center rounded-[var(--radius-pill)] border border-input bg-card px-2.5 text-xs font-semibold text-brand sm:hidden"
            >
              {REGION_SEGMENTS.find((seg) => seg.id === activeRegionSegment)?.label ?? "US $"}
            </button>

            {/* Light | Dark Segmented Toggle (>= 1024px) */}
            <div
              role="radiogroup"
              aria-label={labels.themeLabel}
              className="hidden items-center rounded-[var(--radius-pill)] border border-border bg-secondary p-0.5 lg:inline-flex"
            >
              <button
                type="button"
                role="radio"
                aria-checked={theme === "light"}
                onClick={() => setTheme("light")}
                className={cn(
                  "rounded-[var(--radius-pill)] px-2 py-1 text-xs leading-none whitespace-nowrap transition-colors duration-150",
                  theme === "light"
                    ? "bg-card font-semibold text-foreground shadow-[var(--shadow-pill)]"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {labels.themeLight}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === "dark"}
                onClick={() => setTheme("dark")}
                className={cn(
                  "rounded-[var(--radius-pill)] px-2 py-1 text-xs leading-none whitespace-nowrap transition-colors duration-150",
                  theme === "dark"
                    ? "bg-card font-semibold text-foreground shadow-[var(--shadow-pill)]"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {labels.themeDark}
              </button>
            </div>

            {/* 6-Language Picker (>= 1024px) */}
            <div ref={localeRef} className="relative hidden lg:block">
              <button
                type="button"
                aria-expanded={localeMenuOpen}
                aria-haspopup="menu"
                aria-label={labels.localeLabel}
                onClick={() => setLocaleMenuOpen((prev) => !prev)}
                className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-pill)] border border-input bg-card px-2.5 text-xs font-semibold uppercase text-foreground transition-colors hover:border-brand"
              >
                <Globe className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span>{locale}</span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
              </button>

              {localeMenuOpen && (
                <div
                  role="menu"
                  className="absolute top-full right-0 z-50 mt-2 w-44 rounded-[var(--radius-card)] border border-border bg-popover p-1.5 shadow-[var(--shadow-float)]"
                >
                  {SUPPORTED_LOCALES.map((loc) => {
                    const meta = LOCALE_METADATA[loc];
                    const isCurrent = loc === locale;
                    return (
                      <Link
                        key={loc}
                        role="menuitem"
                        href={switchLocalePath(pathname, loc)}
                        onClick={() => setLocaleMenuOpen(false)}
                        className={cn(
                          "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                          isCurrent
                            ? "bg-brand/10 font-semibold text-brand"
                            : "text-popover-foreground hover:bg-secondary",
                        )}
                      >
                        <span>{meta.nativeName}</span>
                        <span className="spec-mono uppercase text-muted-foreground">{loc}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile Drawer Toggle (< 1024px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? labels.menuClose : labels.menuOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-card text-foreground lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer (< 1024px) */}
        {mobileMenuOpen && (
          <div className="border-b border-border bg-card px-4 pt-3 pb-5 shadow-[var(--shadow-float)] lg:hidden">
            <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-1.5">
              {primaryNav.map((item) => {
                const isActive = canonicalPath === item.matchPrefix || canonicalPath.startsWith(`${item.matchPrefix}/`);
                return (
                  <Link
                    key={item.href}
                    href={localeHref(locale, item.href)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "border-brand bg-brand/10 font-semibold text-brand"
                        : "border-border bg-background text-foreground hover:border-brand",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
              {secondaryDrawerNav.map((item) => (
                <Link
                  key={item.href}
                  href={localeHref(locale, item.href)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-pill)] border border-border bg-secondary px-3 py-1 text-xs font-medium text-foreground hover:border-brand"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              {/* Region selector in drawer */}
              <div
                role="radiogroup"
                aria-label={labels.regionLabel}
                className="inline-flex items-center rounded-[var(--radius-pill)] border border-border bg-secondary p-0.5"
              >
                {REGION_SEGMENTS.map((seg) => {
                  const isSelected = activeRegionSegment === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setRegion(seg.targetRegion)}
                      className={cn(
                        "rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-medium",
                        isSelected
                          ? "bg-card font-semibold text-brand shadow-[var(--shadow-pill)]"
                          : "text-muted-foreground",
                      )}
                    >
                      {seg.label}
                    </button>
                  );
                })}
              </div>

              {/* Theme toggle in drawer */}
              <div
                role="radiogroup"
                aria-label={labels.themeLabel}
                className="inline-flex items-center rounded-[var(--radius-pill)] border border-border bg-secondary p-0.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={theme === "light"}
                  onClick={() => setTheme("light")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-medium",
                    theme === "light"
                      ? "bg-card font-semibold text-foreground shadow-[var(--shadow-pill)]"
                      : "text-muted-foreground",
                  )}
                >
                  <Sun className="h-3 w-3" aria-hidden="true" />
                  {labels.themeLight}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={theme === "dark"}
                  onClick={() => setTheme("dark")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-medium",
                    theme === "dark"
                      ? "bg-card font-semibold text-foreground shadow-[var(--shadow-pill)]"
                      : "text-muted-foreground",
                  )}
                >
                  <Moon className="h-3 w-3" aria-hidden="true" />
                  {labels.themeDark}
                </button>
              </div>
            </div>

            {/* 6-Locale Switcher in drawer */}
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
              {SUPPORTED_LOCALES.map((loc) => {
                const meta = LOCALE_METADATA[loc];
                const isCurrent = loc === locale;
                return (
                  <Link
                    key={loc}
                    href={switchLocalePath(pathname, loc)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "rounded-[var(--radius-pill)] border px-2.5 py-1 text-xs font-medium",
                      isCurrent
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-input bg-card text-foreground hover:border-brand",
                    )}
                  >
                    {meta.nativeName}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </header>

      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        locale={locale}
        items={searchItems}
        labels={labels.quickSearch}
      />
    </>
  );
}
