import {
  DEFAULT_LOCALE,
  LOCALE_METADATA,
  NON_DEFAULT_LOCALES,
  SUPPORTED_LOCALES,
  createMessageFormatter,
  getLocaleMeta,
  isSupportedLocale,
  localizePath,
  stripLocalePrefix,
  type IcuMessageValues,
  type Locale,
  type LocaleMeta,
} from "@homenas/catalog";
import { getMessagesForLocale } from "./catalog-data";

export {
  DEFAULT_LOCALE,
  LOCALE_METADATA,
  NON_DEFAULT_LOCALES,
  SUPPORTED_LOCALES,
  getLocaleMeta,
  isSupportedLocale,
  stripLocalePrefix,
  type IcuMessageValues,
  type Locale,
  type LocaleMeta,
};

export type TranslatorFn = (key: string, params?: IcuMessageValues) => string;

const translatorCache = new Map<Locale, TranslatorFn>();

/**
 * Returns a cached ICU translator for the requested locale with automatic English fallback.
 */
export function createTranslator(locale: Locale): TranslatorFn {
  const cached = translatorCache.get(locale);
  if (cached !== undefined) {
    return cached;
  }

  const messages = getMessagesForLocale(locale);
  const fallback = locale === DEFAULT_LOCALE ? undefined : getMessagesForLocale(DEFAULT_LOCALE);
  const formatter = createMessageFormatter(messages, locale, fallback);
  translatorCache.set(locale, formatter);
  return formatter;
}

/**
 * Builds a localized internal route href with consistent trailing slash.
 * English ("en") uses root paths without prefix; other locales prefix with "/<locale>".
 * Preserves optional query string and hash fragments.
 */
export function localeHref(locale: Locale, path: string): string {
  const trimmed = path.trim();
  if (trimmed.length === 0) {
    return locale === DEFAULT_LOCALE ? "/" : `/${locale}/`;
  }

  const hashIdx = trimmed.indexOf("#");
  const withoutHash = hashIdx >= 0 ? trimmed.slice(0, hashIdx) : trimmed;
  const hashPart = hashIdx >= 0 ? trimmed.slice(hashIdx) : "";

  const queryIdx = withoutHash.indexOf("?");
  const rawPathname = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;
  const queryPart = queryIdx >= 0 ? withoutHash.slice(queryIdx) : "";

  const stripped = stripLocalePrefix(rawPathname).path;
  const localized = localizePath(stripped, locale);
  const withTrailingSlash = localized === "/" ? "/" : localized.endsWith("/") ? localized : `${localized}/`;

  return `${withTrailingSlash}${queryPart}${hashPart}`;
}

/**
 * Switches the active pathname to another locale while preserving the current route path.
 */
export function switchLocalePath(currentPathname: string, targetLocale: Locale): string {
  const stripped = stripLocalePrefix(currentPathname).path;
  return localeHref(targetLocale, stripped);
}

/**
 * Safely selects localized text from a multi-locale dictionary with English fallback.
 */
export function pickLocalizedText(map: Readonly<Partial<Record<Locale, string>>>, locale: Locale): string {
  return map[locale] ?? map[DEFAULT_LOCALE] ?? "";
}
