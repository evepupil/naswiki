import type { ReactNode } from "react";
import { getQuickSearchItems } from "@/lib/catalog-data";
import { createTranslator, type Locale } from "@/lib/i18n";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader, type SiteHeaderLabels } from "./SiteHeader";

export interface SiteShellProps {
  readonly locale: Locale;
  readonly children: ReactNode;
}

/**
 * Concise top-bar labels keep the 6 primary navigation items single-line and uncluttered at 1280px/1440px.
 */
function conciseNavLabels(
  locale: Locale,
  t: ReturnType<typeof createTranslator>,
): Pick<SiteHeaderLabels, "navScreener" | "navTco" | "navMigration" | "navCatalog" | "navDrives" | "navCompare"> {
  if (locale === "en") {
    return {
      navScreener: "Screener",
      navTco: "3-Year TCO",
      navMigration: "Migration",
      navCatalog: "NAS",
      navDrives: "Drives",
      navCompare: "Compare",
    };
  }
  if (locale === "fr") {
    return {
      navScreener: "Sélecteur",
      navTco: t("nav.tco"),
      navMigration: t("nav.migration"),
      navCatalog: "NAS",
      navDrives: t("nav.drives"),
      navCompare: t("nav.compare"),
    };
  }
  if (locale === "es") {
    return {
      navScreener: "Selector",
      navTco: t("nav.tco"),
      navMigration: t("nav.migration"),
      navCatalog: "NAS",
      navDrives: t("nav.drives"),
      navCompare: t("nav.compare"),
    };
  }
  return {
    navScreener: t("nav.screener"),
    navTco: t("nav.tco"),
    navMigration: t("nav.migration"),
    navCatalog: locale === "de" ? "NAS" : t("nav.catalog"),
    navDrives: t("nav.drives"),
    navCompare: t("nav.compare"),
  };
}

export function SiteShell({ locale, children }: SiteShellProps) {
  const t = createTranslator(locale);
  const searchItems = getQuickSearchItems();
  const nav = conciseNavLabels(locale, t);

  const headerLabels: SiteHeaderLabels = {
    siteName: t("site.name"),
    navScreener: nav.navScreener,
    navTco: nav.navTco,
    navMigration: nav.navMigration,
    navCatalog: nav.navCatalog,
    navDrives: nav.navDrives,
    navCompare: nav.navCompare,
    navMemory: t("nav.memory"),
    navBrands: t("nav.brands"),
    navCountries: t("nav.countries"),
    navGuides: t("nav.guides"),
    navGlossary: t("nav.glossary"),
    navOpenData: t("nav.openData"),
    navAbout: t("shell.footerAbout"),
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
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        {t("shell.skipToContent")}
      </a>
      <SiteHeader locale={locale} searchItems={searchItems} labels={headerLabels} />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-5 py-6 md:px-6 md:py-8">
        {children}
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
