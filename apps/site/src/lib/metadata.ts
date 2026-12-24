import type { Metadata } from "next";
import { siteConfig } from "./catalog-data";
import { DEFAULT_LOCALE, LOCALE_METADATA, SUPPORTED_LOCALES, localeHref, type Locale } from "./i18n";

export const SITE_URL = siteConfig.siteUrl.replace(/\/+$/, "");
export const SITE_NAME = siteConfig.siteName;

export interface BuildPageMetadataInput {
  readonly locale: Locale;
  readonly pathname: string;
  readonly title: string;
  readonly description: string;
  readonly ogType?: "website" | "article";
  readonly noIndex?: boolean;
}

function toOgLocale(bcp47: string): string {
  return bcp47.replace("-", "_");
}

function absoluteLocalizedUrl(locale: Locale, pathname: string): string {
  return `${SITE_URL}${localeHref(locale, pathname)}`;
}

/**
 * Generates strict static-export page metadata with canonical URL,
 * bidirectional 6-locale hreflang alternates + x-default, and OpenGraph tags.
 */
export function buildPageMetadata(input: BuildPageMetadataInput): Metadata {
  const { locale, pathname, title, description, ogType = "website", noIndex = false } = input;
  const canonicalUrl = absoluteLocalizedUrl(locale, pathname);

  const languages: Record<string, string> = {};
  for (const loc of SUPPORTED_LOCALES) {
    languages[LOCALE_METADATA[loc].hreflang] = absoluteLocalizedUrl(loc, pathname);
  }
  languages["x-default"] = absoluteLocalizedUrl(DEFAULT_LOCALE, pathname);

  const ogLocale = toOgLocale(LOCALE_METADATA[locale].bcp47);
  const alternateOgLocales = SUPPORTED_LOCALES.filter((loc) => loc !== locale).map((loc) =>
    toOgLocale(LOCALE_METADATA[loc].bcp47),
  );

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
    openGraph: {
      type: ogType,
      siteName: SITE_NAME,
      title,
      description,
      url: canonicalUrl,
      locale: ogLocale,
      alternateLocale: alternateOgLocales,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
