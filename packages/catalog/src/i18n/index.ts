import { IntlMessageFormat } from "intl-messageformat";
import { z } from "zod";
import type { CurrencyCode, MarketRegion } from "../currency/index.js";

export const SUPPORTED_LOCALES = ["en", "de", "ja", "fr", "es", "zh"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const LocaleSchema = z.enum(SUPPORTED_LOCALES);

export const DEFAULT_LOCALE: Locale = "en";
export const NON_DEFAULT_LOCALES = ["de", "ja", "fr", "es", "zh"] as const;

export interface LocaleMeta {
  readonly locale: Locale;
  readonly bcp47: string;
  readonly hreflang: string;
  readonly nativeName: string;
  readonly englishName: string;
  readonly defaultCurrency: CurrencyCode;
  readonly defaultRegion: MarketRegion;
}

export const LOCALE_METADATA: Record<Locale, LocaleMeta> = {
  en: {
    locale: "en",
    bcp47: "en-US",
    hreflang: "en",
    nativeName: "English",
    englishName: "English",
    defaultCurrency: "USD",
    defaultRegion: "US",
  },
  de: {
    locale: "de",
    bcp47: "de-DE",
    hreflang: "de",
    nativeName: "Deutsch",
    englishName: "German",
    defaultCurrency: "EUR",
    defaultRegion: "DE",
  },
  ja: {
    locale: "ja",
    bcp47: "ja-JP",
    hreflang: "ja",
    nativeName: "日本語",
    englishName: "Japanese",
    defaultCurrency: "JPY",
    defaultRegion: "JP",
  },
  fr: {
    locale: "fr",
    bcp47: "fr-FR",
    hreflang: "fr",
    nativeName: "Français",
    englishName: "French",
    defaultCurrency: "EUR",
    defaultRegion: "EU",
  },
  es: {
    locale: "es",
    bcp47: "es-ES",
    hreflang: "es",
    nativeName: "Español",
    englishName: "Spanish",
    defaultCurrency: "EUR",
    defaultRegion: "EU",
  },
  zh: {
    locale: "zh",
    bcp47: "zh-CN",
    hreflang: "zh",
    nativeName: "简体中文",
    englishName: "Simplified Chinese",
    defaultCurrency: "CNY",
    defaultRegion: "US",
  },
};

export function isSupportedLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function getLocaleMeta(locale: Locale): LocaleMeta {
  return LOCALE_METADATA[locale];
}

export type IcuMessageValues = Readonly<Record<string, string | number | boolean | Date | null | undefined>>;

const formatterCache = new Map<string, IntlMessageFormat>();

function getCompiledMessage(template: string, bcp47: string): IntlMessageFormat {
  const cacheKey = `${bcp47}\u0000${template}`;
  const cached = formatterCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  const compiled = new IntlMessageFormat(template, bcp47);
  formatterCache.set(cacheKey, compiled);
  return compiled;
}

/**
 * Formats an ICU MessageFormat string for one of the six supported locales.
 */
export function formatIcuMessage(template: string, locale: Locale, values?: IcuMessageValues): string {
  const bcp47 = LOCALE_METADATA[locale].bcp47;
  const compiled = getCompiledMessage(template, bcp47);
  const formatted = compiled.format(values);
  if (typeof formatted === "string") {
    return formatted;
  }
  if (Array.isArray(formatted)) {
    return formatted.map((part) => String(part)).join("");
  }
  return String(formatted);
}

export type MessageDictionary = Readonly<Record<string, string>>;

/**
 * Creates a typed message lookup & ICU formatter with optional fallback dictionary (typically English).
 */
export function createMessageFormatter(
  messages: MessageDictionary,
  locale: Locale,
  fallbackMessages?: MessageDictionary,
): (key: string, values?: IcuMessageValues) => string {
  return (key: string, values?: IcuMessageValues): string => {
    const template = messages[key] ?? fallbackMessages?.[key];
    if (template === undefined) {
      return key;
    }
    return formatIcuMessage(template, locale, values);
  };
}

function normalizeRoutePath(path: string): string {
  const trimmed = path.trim();
  if (trimmed.length === 0 || trimmed === "/") {
    return "/";
  }
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, "/");
  return collapsed.length > 1 && collapsed.endsWith("/") ? collapsed.slice(0, -1) : collapsed;
}

/**
 * Builds the canonical localized route path.
 * Default locale ("en") uses root paths without prefix; other locales use "/<locale>".
 */
export function localizePath(path: string, locale: Locale): string {
  const normalized = normalizeRoutePath(path);
  if (locale === DEFAULT_LOCALE) {
    return normalized;
  }
  if (normalized === "/") {
    return `/${locale}`;
  }
  return `/${locale}${normalized}`;
}

/**
 * Extracts locale and canonical locale-free route path from any pathname.
 */
export function stripLocalePrefix(pathname: string): { readonly locale: Locale; readonly path: string } {
  const normalized = normalizeRoutePath(pathname);
  const segments = normalized.split("/").filter((seg) => seg.length > 0);
  const firstSegment = segments[0];
  if (firstSegment !== undefined && firstSegment !== DEFAULT_LOCALE && isSupportedLocale(firstSegment)) {
    const rest = segments.slice(1).join("/");
    return {
      locale: firstSegment,
      path: rest.length === 0 ? "/" : `/${rest}`,
    };
  }
  return {
    locale: DEFAULT_LOCALE,
    path: normalized,
  };
}

export interface HreflangLink {
  readonly hreflang: string;
  readonly locale: Locale | "x-default";
  readonly href: string;
}

/**
 * Builds bidirectional hreflang alternate entries for all six locales plus x-default pointing to English.
 */
export function buildHreflangLinks(
  path: string,
  siteUrl: string,
  locales: readonly Locale[] = SUPPORTED_LOCALES,
): readonly HreflangLink[] {
  const cleanOrigin = siteUrl.replace(/\/+$/, "");
  const canonicalPath = stripLocalePrefix(path).path;

  const entries: HreflangLink[] = locales.map((loc) => ({
    hreflang: LOCALE_METADATA[loc].hreflang,
    locale: loc,
    href: `${cleanOrigin}${localizePath(canonicalPath, loc)}`,
  }));

  entries.push({
    hreflang: "x-default",
    locale: "x-default",
    href: `${cleanOrigin}${localizePath(canonicalPath, DEFAULT_LOCALE)}`,
  });

  return entries;
}
