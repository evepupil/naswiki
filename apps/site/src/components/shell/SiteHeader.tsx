"use client";

import type { MarketRegion } from "@homenas/catalog";
import { Menu, Moon, Sun, X } from "lucide-react";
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
import { LanguageMenu } from "./LanguageMenu";
import type { QuickSearchLabels } from "./QuickSearchModal";
import { SearchPill } from "./SearchPill";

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
  readonly navCountries?: string;
  readonly navGlossary?: string;
  readonly navAbout?: string;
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
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true" className="size-7 shrink-0">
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

/**
 * Site header aligned with wiki-tpl:
 * - Page-background `#F5F5F5` (dark `#121212`) sticky bar with `border-b border-border` and 72px/80px height.
 * - Left: brand teal mark + `HomeNASWiki` wordmark (700 weight; brand color reserved for logo and search submit only).
 * - Concise non-wrapping nav links: Screener / 3-Year TCO / Migration / NAS / Drives / Compare.
 * - Floating pure-white `SearchPill` with live thumbnail suggestions.
 * - Right: compact region/currency toggle, theme toggle, globe language menu, and circular main menu.
 * - Mobile (`<768px`): full-width `SearchPill` + circular menu trigger only.
 */
export function SiteHeader({ locale, searchItems, labels }: SiteHeaderProps) {
  const pathname = usePathname() ?? "/";
  const { region, currency, theme, setRegion, setTheme, toggleTheme } = usePreferences();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const canonicalPath = stripLocalePrefix(pathname).path;
  const activeRegionSegment = resolveActiveRegionSegment(region, currency);
  const activeRegionLabel = REGION_SEGMENTS.find((seg) => seg.id === activeRegionSegment)?.label ?? "US $";

  const primaryNav = [
    { href: "/screener/", label: labels.navScreener, matchPrefix: "/screener", showOnLg: true },
    { href: "/tco-calculator/", label: labels.navTco, matchPrefix: "/tco-calculator", showOnLg: true },
    { href: "/migration/", label: labels.navMigration, matchPrefix: "/migration", showOnLg: false },
    { href: "/nas/", label: labels.navCatalog, matchPrefix: "/nas", showOnLg: true },
    { href: "/drives/", label: labels.navDrives, matchPrefix: "/drives", showOnLg: false },
    { href: "/compare/", label: labels.navCompare, matchPrefix: "/compare", showOnLg: true },
  ] as const;

  const secondaryLinks = [
    { href: "/memory/", label: labels.navMemory },
    { href: "/brands/", label: labels.navBrands },
    ...(labels.navCountries ? [{ href: "/countries/", label: labels.navCountries }] : []),
    { href: "/guides/", label: labels.navGuides },
    ...(labels.navGlossary ? [{ href: "/glossary/", label: labels.navGlossary }] : []),
    { href: "/data/", label: labels.navOpenData },
    ...(labels.navAbout ? [{ href: "/about/", label: labels.navAbout }] : []),
  ];

  // Close main menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const handlePointerDown = (event: MouseEvent): void => {
      if (menuRef.current !== null && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const cycleRegion = (): void => {
    const idx = REGION_SEGMENTS.findIndex((seg) => seg.id === activeRegionSegment);
    const next = REGION_SEGMENTS[(idx + 1) % REGION_SEGMENTS.length];
    if (next !== undefined) {
      setRegion(next.targetRegion);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-[72px] w-full max-w-[var(--container-max)] items-center justify-between gap-3 px-5 md:h-20 md:gap-4 md:px-6">
        {/* Left: Brand Teal Logo (hidden on <md to keep mobile focused on search + menu like wiki-tpl) */}
        <Link
          href={localeHref(locale, "/")}
          aria-label={labels.siteName}
          className="hidden shrink-0 items-center gap-1.5 text-brand transition-opacity hover:opacity-90 md:flex"
        >
          <NasBayLogoMark />
          <span className="text-[20px] leading-none font-bold tracking-[-0.03em]">{labels.siteName}</span>
        </Link>

        {/* Primary concise navigation (>= lg shows core 4; >= xl shows all 6) */}
        <nav aria-label="Primary" className="hidden shrink-0 items-center gap-4 lg:flex">
          {primaryNav.map((item) => {
            const isActive = canonicalPath === item.matchPrefix || canonicalPath.startsWith(`${item.matchPrefix}/`);
            return (
              <Link
                key={item.href}
                href={localeHref(locale, item.href)}
                className={cn(
                  "relative py-2 text-sm leading-5 whitespace-nowrap transition-colors duration-150",
                  item.showOnLg ? "inline-flex items-center" : "hidden items-center xl:inline-flex",
                  isActive
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                {isActive ? (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-foreground" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Center / Center-Right: Floating Pure-White Pill Search */}
        <div className="min-w-0 flex-1 md:max-w-[340px] lg:max-w-[310px] xl:max-w-[330px]">
          <SearchPill
            locale={locale}
            items={searchItems}
            placeholder={labels.searchPlaceholder}
            submitLabel={labels.searchShortcut}
            noResultsTemplate={labels.quickSearch.noResultsTemplate}
          />
        </div>

        {/* Right: Compact Region, Theme, Language Globe, and Circular Main Menu */}
        <div className="flex shrink-0 items-center gap-1">
          {/* Compact Region / Currency Cycle Button (>= md) */}
          <button
            type="button"
            onClick={cycleRegion}
            aria-label={`${labels.regionLabel}: ${activeRegionLabel}`}
            title={labels.regionLabel}
            className="hidden h-10 items-center rounded-full px-3 text-xs font-semibold whitespace-nowrap text-foreground tabular-nums transition-colors hover:bg-muted md:inline-flex"
          >
            {activeRegionLabel}
          </button>

          {/* Compact Theme Toggle Icon (>= md) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`${labels.themeLabel}: ${theme === "dark" ? labels.themeDark : labels.themeLight}`}
            title={theme === "dark" ? labels.themeLight : labels.themeDark}
            className="hidden size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-muted md:grid"
          >
            {theme === "dark" ? (
              <Sun className="size-4" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Moon className="size-4" strokeWidth={2} aria-hidden="true" />
            )}
          </button>

          {/* Globe Language Switcher (>= md) */}
          <LanguageMenu locale={locale} ariaLabel={labels.localeLabel} className="hidden md:block" />

          {/* Main Menu Circular Trigger (always visible, matches wiki-tpl MainMenu) */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={menuOpen ? labels.menuClose : labels.menuOpen}
              className={cn(
                "grid size-10 place-items-center rounded-full border border-input bg-card text-foreground transition-shadow hover:shadow-float",
                menuOpen && "shadow-float",
              )}
            >
              {menuOpen ? (
                <X className="size-4" strokeWidth={2.25} aria-hidden="true" />
              ) : (
                <Menu className="size-4" strokeWidth={2.25} aria-hidden="true" />
              )}
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute top-full right-0 z-50 mt-2.5 w-64 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-float"
              >
                {/* Mobile-only home wordmark link */}
                <Link
                  role="menuitem"
                  href={localeHref(locale, "/")}
                  onClick={() => setMenuOpen(false)}
                  className="mb-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-brand hover:bg-muted md:hidden"
                >
                  <NasBayLogoMark />
                  <span>{labels.siteName}</span>
                </Link>

                {/* Primary links */}
                <div className="flex flex-col">
                  {primaryNav.map((item) => {
                    const isActive =
                      canonicalPath === item.matchPrefix || canonicalPath.startsWith(`${item.matchPrefix}/`);
                    return (
                      <Link
                        key={item.href}
                        role="menuitem"
                        href={localeHref(locale, item.href)}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted",
                          isActive ? "font-semibold text-foreground" : "font-medium text-popover-foreground",
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>

                <div className="my-2 h-px bg-border" />

                {/* Secondary catalog & open data links */}
                <div className="flex flex-col">
                  {secondaryLinks.map((item) => (
                    <Link
                      key={item.href}
                      role="menuitem"
                      href={localeHref(locale, item.href)}
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm text-popover-foreground transition-colors hover:bg-muted"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>

                {/* Mobile preferences: Region, Theme, and Languages */}
                <div className="mt-2 border-t border-border pt-2.5 md:hidden">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div
                      role="radiogroup"
                      aria-label={labels.regionLabel}
                      className="inline-flex items-center rounded-full bg-secondary p-0.5"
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
                              "rounded-full px-2 py-1 text-xs font-medium",
                              isSelected ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground",
                            )}
                          >
                            {seg.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                      aria-label={labels.themeLabel}
                      className="inline-flex h-7 items-center gap-1 rounded-full bg-secondary px-2.5 text-xs font-medium text-foreground"
                    >
                      {theme === "dark" ? (
                        <>
                          <Sun className="size-3.5" aria-hidden="true" />
                          <span>{labels.themeLight}</span>
                        </>
                      ) : (
                        <>
                          <Moon className="size-3.5" aria-hidden="true" />
                          <span>{labels.themeDark}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1 px-1">
                    {SUPPORTED_LOCALES.map((loc) => {
                      const meta = LOCALE_METADATA[loc];
                      const isCurrent = loc === locale;
                      return (
                        <a
                          key={loc}
                          href={switchLocalePath(pathname, loc)}
                          hrefLang={loc}
                          lang={loc}
                          onClick={() => setMenuOpen(false)}
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                            isCurrent ? "bg-foreground text-background" : "bg-secondary text-foreground hover:bg-muted",
                          )}
                        >
                          {meta.nativeName}
                        </a>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
