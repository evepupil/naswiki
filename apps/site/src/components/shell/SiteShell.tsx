import type { ReactNode } from "react";
import { getQuickSearchItems } from "@/lib/catalog-data";
import { createTranslator, type Locale } from "@/lib/i18n";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader, type SiteHeaderLabels } from "./SiteHeader";

export interface SiteShellProps {
  readonly locale: Locale;
  readonly children: ReactNode;
}

export function SiteShell({ locale, children }: SiteShellProps) {
  const t = createTranslator(locale);
  const searchItems = getQuickSearchItems();

  const headerLabels: SiteHeaderLabels = {
    siteName: t("site.name"),
    navScreener: t("nav.screener"),
    navTco: t("nav.tco"),
    navMigration: t("nav.migration"),
    navCatalog: t("nav.catalog"),
    navDrives: t("nav.drives"),
    navCompare: t("nav.compare"),
    navMemory: t("nav.memory"),
    navBrands: t("nav.brands"),
    navGuides: t("nav.guides"),
    navOpenData: t("nav.openData"),
    searchPlaceholder: t("shell.searchPlaceholder"),
    searchShortcut: t("shell.searchShortcut"),
    regionLabel: t("shell.regionLabel"),
    themeLabel: t("shell.themeLabel"),
    themeLight: t("shell.themeLight"),
    themeDark: t("shell.themeDark"),
    localeLabel: t("shell.localeLabel"),
    menuOpen: t("shell.menuOpen"),
    menuClose: t("shell.menuClose"),
    quickSearch: {
      placeholder: t("shell.searchPlaceholder"),
      noResultsTemplate: t("shell.searchNoResults", { query: "{query}" }),
      close: t("shell.close"),
      clear: t("shell.searchClear"),
      categoryAll: t("catalog.filterBrandAll"),
      categoryNas: t("nav.catalog"),
      categoryHdd: t("nav.drives"),
      categoryRam: t("nav.memory"),
    },
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-foreground"
      >
        {t("shell.skipToContent")}
      </a>
      <SiteHeader locale={locale} searchItems={searchItems} labels={headerLabels} />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-5 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
